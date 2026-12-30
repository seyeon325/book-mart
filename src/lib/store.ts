import { create } from 'zustand'
import type { Row, TableName, Tables } from '../types'
import { debounce, nowIso } from './util'

/**
 * 로컬 우선(local-first) 저장소.
 *  - 모든 변경은 즉시 메모리 → localStorage 에 기록된다 (자동 저장, 새로고침 유지).
 *  - 변경된 행은 dirty 로 표시되고, Supabase 가 연결되어 있으면 sync.ts 가 서버로 올린다.
 *  - 이미지 파일은 용량 때문에 IndexedDB(assets.ts)에 따로 보관한다.
 */
const KEY = 'bookmart:v1'

export const emptyDb = (): Tables => ({
  books: {}, notes: {}, blocks: {}, sessions: {}, templates: {},
  collections: {}, rewards: {}, storeSettings: {}, userSettings: {},
})
export const TABLES = Object.keys(emptyDb()) as TableName[]

interface Persisted {
  db: Tables
  dirty: Record<string, 1>
  lastPulledAt: string | null
  ownerId: string | null
}

interface State extends Persisted {
  saveState: 'saved' | 'saving' | 'error'
  put: <T extends TableName>(table: T, row: Omit<Tables[T][string], 'updatedAt'> & { updatedAt?: string }) => void
  putMany: <T extends TableName>(table: T, rows: Array<Omit<Tables[T][string], 'updatedAt'>>) => void
  remove: (table: TableName, id: string) => void
  mergeRemote: (table: TableName, rows: Row[]) => void
  clearDirty: (keys: string[]) => void
  replaceAll: (db: Tables, opts?: { ownerId?: string | null; markDirty?: boolean }) => void
  setMeta: (p: Partial<Pick<Persisted, 'lastPulledAt' | 'ownerId'>>) => void
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Persisted
      return { db: { ...emptyDb(), ...p.db }, dirty: p.dirty ?? {}, lastPulledAt: p.lastPulledAt ?? null, ownerId: p.ownerId ?? null }
    }
  } catch (e) {
    console.error('저장된 데이터를 읽지 못했습니다', e)
  }
  return { db: emptyDb(), dirty: {}, lastPulledAt: null, ownerId: null }
}

export const useStore = create<State>((set) => ({
  ...load(),
  saveState: 'saved',
  put: (table, row) =>
    set((s) => {
      const r = { ...row, updatedAt: nowIso() } as any
      return {
        db: { ...s.db, [table]: { ...s.db[table], [r.id]: r } },
        dirty: { ...s.dirty, [`${table}:${r.id}`]: 1 },
      }
    }),
  putMany: (table, rows) =>
    set((s) => {
      if (!rows.length) return s
      const t = { ...s.db[table] } as any
      const dirty = { ...s.dirty }
      const at = nowIso()
      for (const row of rows) {
        t[(row as any).id] = { ...row, updatedAt: at }
        dirty[`${table}:${(row as any).id}`] = 1
      }
      return { db: { ...s.db, [table]: t }, dirty }
    }),
  remove: (table, id) =>
    set((s) => {
      const cur = (s.db[table] as any)[id]
      if (!cur) return s
      return {
        db: { ...s.db, [table]: { ...s.db[table], [id]: { ...cur, deleted: true, updatedAt: nowIso() } } },
        dirty: { ...s.dirty, [`${table}:${id}`]: 1 },
      }
    }),
  mergeRemote: (table, rows) =>
    set((s) => {
      const t = { ...s.db[table] } as Record<string, Row>
      let changed = false
      for (const r of rows) {
        const local = t[r.id]
        // 마지막에 쓴 쪽이 이긴다 (last-write-wins)
        if (!local || r.updatedAt > local.updatedAt) { t[r.id] = r; changed = true }
      }
      return changed ? { db: { ...s.db, [table]: t } as Tables } : s
    }),
  clearDirty: (keys) =>
    set((s) => {
      const dirty = { ...s.dirty }
      keys.forEach((k) => delete dirty[k])
      return { dirty }
    }),
  replaceAll: (db, opts) =>
    set((s) => {
      const full = { ...emptyDb(), ...db }
      const dirty: Record<string, 1> = {}
      if (opts?.markDirty) for (const t of TABLES) for (const id of Object.keys(full[t])) dirty[`${t}:${id}`] = 1
      return { db: full, dirty, lastPulledAt: null, ownerId: opts?.ownerId !== undefined ? opts.ownerId : s.ownerId }
    }),
  setMeta: (p) => set(p),
}))

// ── 자동 저장 ────────────────────────────────────────────────
function persist() {
  const { db, dirty, lastPulledAt, ownerId } = useStore.getState()
  try {
    localStorage.setItem(KEY, JSON.stringify({ db, dirty, lastPulledAt, ownerId } satisfies Persisted))
    useStore.setState({ saveState: 'saved' })
  } catch (e) {
    console.error(e)
    useStore.setState({ saveState: 'error' })
  }
}
const persistSoon = debounce(persist, 250)

useStore.subscribe((s, prev) => {
  if (s.db !== prev.db || s.dirty !== prev.dirty || s.lastPulledAt !== prev.lastPulledAt || s.ownerId !== prev.ownerId) {
    if (s.saveState !== 'saving') useStore.setState({ saveState: 'saving' })
    persistSoon()
  }
})
// 탭을 닫거나 숨길 때는 기다리지 않고 바로 기록해 작성 중인 내용을 지킨다.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => persistSoon.flush())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persistSoon.flush() })
  // 다른 탭에서 바뀐 내용 반영
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      try {
        const p = JSON.parse(e.newValue) as Persisted
        useStore.setState({ db: { ...emptyDb(), ...p.db }, dirty: p.dirty, lastPulledAt: p.lastPulledAt, ownerId: p.ownerId })
      } catch { /* 무시 */ }
    }
  })
}

export const db = () => useStore.getState().db

// ── 토스트 ───────────────────────────────────────────────────
export interface Toast { id: number; text: string; tone: 'info' | 'stamp' | 'error' }
export const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }))
let toastId = 0
export function toast(text: string, tone: Toast['tone'] = 'info') {
  const id = ++toastId
  useToasts.setState((s) => ({ list: [...s.list, { id, text, tone }] }))
  setTimeout(() => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) })), 3200)
}
