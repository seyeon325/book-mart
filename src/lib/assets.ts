import { createStore, del, get, keys, set } from 'idb-keyval'
import { useEffect, useState } from 'react'
import { IMAGE_BUCKET, supabase } from './supabase'
import { uid } from './util'

/**
 * 이미지 파일 저장소.
 *  - 기기 안에서는 IndexedDB 에 Blob 으로 보관한다.
 *  - 로그인 상태면 Supabase Storage 의 <사용자 id>/<에셋 id> 경로에도 올려 다른 기기에서 내려받는다.
 */
const idb = createStore('bookmart-assets', 'blobs')
const QUEUE_KEY = 'bookmart:assetQueue'
const urlCache = new Map<string, string>()
let currentUserId: string | null = null
export const setAssetUser = (id: string | null) => { currentUserId = id }

const readQueue = (): string[] => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') } catch { return [] } }
const writeQueue = (q: string[]) => localStorage.setItem(QUEUE_KEY, JSON.stringify([...new Set(q)]))

/** 큰 사진은 긴 변 1400px JPEG 으로 줄여 저장한다. */
async function shrink(file: Blob, max = 1400): Promise<Blob> {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 600_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.86))
  } catch {
    return file
  }
}

export async function saveAsset(file: Blob, id = uid()): Promise<string> {
  const blob = await shrink(file)
  await set(id, blob, idb)
  writeQueue([...readQueue(), id])
  void uploadPendingAssets()
  return id
}

export async function uploadPendingAssets() {
  if (!supabase || !currentUserId || !navigator.onLine) return
  for (const id of readQueue()) {
    const blob = await get<Blob>(id, idb)
    if (!blob) { writeQueue(readQueue().filter((x) => x !== id)); continue }
    const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(`${currentUserId}/${id}`, blob, { upsert: true, contentType: blob.type || 'image/jpeg' })
    if (error) { console.warn('이미지 업로드 실패', error.message); return }
    writeQueue(readQueue().filter((x) => x !== id))
  }
}

export async function getAssetBlob(id: string): Promise<Blob | null> {
  const local = await get<Blob>(id, idb)
  if (local) return local
  if (supabase && currentUserId) {
    const { data } = await supabase.storage.from(IMAGE_BUCKET).download(`${currentUserId}/${id}`)
    if (data) { await set(id, data, idb); return data }
  }
  return null
}

export async function getAssetUrl(id: string): Promise<string> {
  if (urlCache.has(id)) return urlCache.get(id)!
  const blob = await getAssetBlob(id)
  if (!blob) return ''
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

export function useAssetUrl(id?: string): string {
  const [url, setUrl] = useState(() => (id && urlCache.get(id)) || '')
  useEffect(() => {
    let on = true
    if (!id) { setUrl(''); return }
    getAssetUrl(id).then((u) => on && setUrl(u))
    return () => { on = false }
  }, [id])
  return url
}

// ── JSON 내보내기/가져오기용 ──
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(r.result as string)
  r.onerror = rej
  r.readAsDataURL(b)
})

export async function exportAssets(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const id of ids) {
    const b = await getAssetBlob(id)
    if (b) out[id] = await toDataUrl(b)
  }
  return out
}

export async function importAssets(map: Record<string, string>) {
  for (const [id, dataUrl] of Object.entries(map)) {
    const blob = await (await fetch(dataUrl)).blob()
    await set(id, blob, idb)
    urlCache.delete(id)
  }
  writeQueue([...readQueue(), ...Object.keys(map)])
}

export async function clearAssets() {
  for (const k of await keys(idb)) await del(k, idb)
  urlCache.clear()
  writeQueue([])
}
