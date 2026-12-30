import type { Tables } from '../types'
import { clearAssets, exportAssets, importAssets } from './assets'
import { ensureStarter } from './rewards'
import { emptyDb, TABLES, useStore } from './store'
import { alive, dayKey } from './util'

interface Backup {
  app: 'book-mart'
  version: 1
  exportedAt: string
  db: Tables
  assets: Record<string, string>
}

function assetIds(db: Tables): string[] {
  const ids = new Set<string>()
  alive(db.books).forEach((b) => b.coverAssetId && ids.add(b.coverAssetId))
  alive(db.blocks).forEach((b) => b.assetId && ids.add(b.assetId))
  return [...ids]
}

export async function exportJson() {
  const { db } = useStore.getState()
  const backup: Backup = { app: 'book-mart', version: 1, exportedAt: new Date().toISOString(), db, assets: await exportAssets(assetIds(db)) }
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `book-mart-${dayKey()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** 백업 파일로 현재 데이터를 교체한다. 로그인 상태라면 가져온 내용이 서버에도 올라간다. */
export async function importJson(file: File) {
  const parsed = JSON.parse(await file.text()) as Backup
  if (parsed.app !== 'book-mart' || !parsed.db) throw new Error('BOOK MART 백업 파일이 아니에요.')
  const next = emptyDb()
  for (const t of TABLES) Object.assign(next[t], parsed.db[t] ?? {})
  await importAssets(parsed.assets ?? {})
  useStore.getState().replaceAll(next, { markDirty: true })
  ensureStarter()
}

/** 이 기기의 모든 기록을 지운다. (로그인 상태에서는 삭제 표시가 서버에도 반영된다) */
export async function resetAll() {
  const st = useStore.getState()
  for (const t of TABLES) for (const r of alive(st.db[t] as any)) st.remove(t, (r as any).id)
  await clearAssets()
  ensureStarter()
}
