import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import type { Row, TableName } from '../types'
import { clearAssets, setAssetUser, uploadPendingAssets } from './assets'
import { ensureStarter } from './rewards'
import { emptyDb, TABLES, toast, useStore } from './store'
import { isCloud, supabase } from './supabase'
import { debounce } from './util'

/**
 * Supabase 동기화.
 *  - push: dirty 로 표시된 행을 테이블별로 upsert
 *  - pull: 마지막으로 받은 시각 이후에 바뀐 행을 받아 last-write-wins 로 병합
 *  - 네트워크가 끊기면 dirty 가 남아 있다가 다시 연결될 때 올라간다.
 */
const REMOTE: Record<TableName, string> = {
  books: 'books',
  notes: 'reading_notes',
  blocks: 'reading_blocks',
  sessions: 'reading_sessions',
  templates: 'templates',
  collections: 'user_collections',
  rewards: 'reward_transactions',
  storeSettings: 'store_settings',
  userSettings: 'user_settings',
}

export type SyncState = 'local' | 'signed-out' | 'idle' | 'syncing' | 'offline' | 'error'
export const useAuth = create<{ user: User | null; ready: boolean; sync: SyncState; lastSyncedAt: string | null; error: string }>(() => ({
  user: null, ready: !isCloud, sync: isCloud ? 'signed-out' : 'local', lastSyncedAt: null, error: '',
}))

let busy = false
let again = false

async function push(userId: string) {
  const { dirty, db, clearDirty } = useStore.getState()
  const keys = Object.keys(dirty)
  if (!keys.length) return
  const groups: Partial<Record<TableName, string[]>> = {}
  for (const k of keys) {
    const i = k.indexOf(':')
    const t = k.slice(0, i) as TableName
    ;(groups[t] ??= []).push(k.slice(i + 1))
  }
  for (const t of Object.keys(groups) as TableName[]) {
    const ids = groups[t]!
    const rows = ids.map((id) => (db[t] as Record<string, Row>)[id]).filter(Boolean)
      .map((r) => ({ user_id: userId, id: r.id, data: r, deleted: !!r.deleted }))
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await supabase!.from(REMOTE[t]).upsert(rows.slice(i, i + 200), { onConflict: 'user_id,id' })
      if (error) throw error
    }
    clearDirty(ids.map((id) => `${t}:${id}`))
  }
}

async function pull() {
  const since = useStore.getState().lastPulledAt ?? '1970-01-01T00:00:00Z'
  let newest = since
  for (const t of TABLES) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase!.from(REMOTE[t]).select('data,updated_at,deleted').gt('updated_at', since).order('updated_at').range(from, from + 999)
      if (error) throw error
      if (data?.length) {
        useStore.getState().mergeRemote(t, data.map((r: any) => ({ ...r.data, deleted: r.deleted || undefined })))
        const last = data[data.length - 1].updated_at as string
        if (last > newest) newest = last
      }
      if (!data || data.length < 1000) break
    }
  }
  useStore.getState().setMeta({ lastPulledAt: newest })
}

export async function syncNow() {
  const { user } = useAuth.getState()
  if (!supabase || !user) return
  if (!navigator.onLine) { useAuth.setState({ sync: 'offline' }); return }
  if (busy) { again = true; return }
  busy = true
  useAuth.setState({ sync: 'syncing', error: '' })
  try {
    await pull()
    await push(user.id)
    ensureStarter()
    await uploadPendingAssets()
    useAuth.setState({ sync: 'idle', lastSyncedAt: new Date().toISOString() })
  } catch (e: any) {
    console.error('동기화 실패', e)
    useAuth.setState({ sync: navigator.onLine ? 'error' : 'offline', error: e?.message ?? String(e) })
  } finally {
    busy = false
    if (again) { again = false; void syncNow() }
  }
}
const syncSoon = debounce(() => void syncNow(), 1500)

async function onUser(user: User | null) {
  const prev = useAuth.getState().user
  useAuth.setState({ user, ready: true, sync: user ? 'idle' : 'signed-out' })
  setAssetUser(user?.id ?? null)
  if (!user || prev?.id === user.id) { if (user) void syncNow(); return }
  const st = useStore.getState()
  if (st.ownerId && st.ownerId !== user.id) {
    // 이 기기에 다른 계정의 데이터가 남아 있으면 섞이지 않게 비운 뒤 새 계정 데이터를 받는다.
    st.replaceAll(emptyDb(), { ownerId: user.id })
    await clearAssets()
  } else if (!st.ownerId) {
    // 로컬 모드로 쓰던 데이터는 처음 로그인한 계정으로 올라간다.
    st.replaceAll(st.db, { ownerId: user.id, markDirty: true })
  }
  await syncNow()
}

export function initSync() {
  if (!supabase) return
  supabase.auth.getSession().then(({ data }) => onUser(data.session?.user ?? null))
  supabase.auth.onAuthStateChange((_e, session) => {
    // 콜백 안에서 바로 Supabase 를 호출하면 잠금이 걸릴 수 있어 다음 틱으로 미룬다.
    setTimeout(() => void onUser(session?.user ?? null), 0)
  })
  useStore.subscribe((s, p) => { if (s.dirty !== p.dirty && Object.keys(s.dirty).length) syncSoon() })
  window.addEventListener('online', () => void syncNow())
  window.addEventListener('offline', () => useAuth.getState().user && useAuth.setState({ sync: 'offline' }))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void syncNow() })
  setInterval(() => void syncNow(), 3 * 60 * 1000)
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password })
  if (error) throw error
}
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase!.auth.signUp({ email, password })
  if (error) throw error
  if (!data.session) toast('확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.')
}
export async function signOut() {
  await syncNow()
  await supabase!.auth.signOut()
}
