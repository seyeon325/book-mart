import { BUILTIN_TEMPLATES } from '../data/templates'
import type { BlockType, Book, BookStatus, Phase, ReadingBlock, ReadingSession, Template, TemplateSeed } from '../types'
import { checkBookRewards, rewardSession } from './rewards'
import { db, toast, useStore } from './store'
import { alive, dayKey, nowIso, uid } from './util'

const st = () => useStore.getState()

// ── 템플릿 ───────────────────────────────────────────────────
export function allTemplates(): Template[] {
  return [...BUILTIN_TEMPLATES, ...alive(db().templates).sort((a, b) => a.name.localeCompare(b.name))]
}
export const findTemplate = (id: string) => allTemplates().find((t) => t.id === id) ?? BUILTIN_TEMPLATES[0]

// ── 책 ──────────────────────────────────────────────────────
export const blankBook = (): Omit<Book, 'updatedAt'> => ({
  id: uid(), title: '', author: '', publisher: '', publishedDate: '', isbn: '', genre: '',
  totalPages: 0, currentPage: 0, startedAt: '', finishedAt: '', rating: 0, tags: [],
  status: 'want', templateId: 'tpl-basic', createdAt: nowIso(), oneLine: '', bestQuote: '',
})

/** 상태에 맞춰 시작일·완료일·진행 페이지를 자연스럽게 채운다. */
function withStatusDefaults<T extends Omit<Book, 'updatedAt'>>(b: T, prev?: Book): T {
  const next = { ...b }
  const today = dayKey()
  if (next.status !== prev?.status) {
    if ((next.status === 'reading' || next.status === 'done') && !next.startedAt) next.startedAt = today
    if (next.status === 'done') {
      if (!next.finishedAt) next.finishedAt = today
      if (next.totalPages > 0) next.currentPage = next.totalPages
    }
    if (next.status !== 'done') next.finishedAt = prev?.status === 'done' ? '' : next.finishedAt
  }
  return next
}

export function saveBook(book: Omit<Book, 'updatedAt'>, isNew: boolean) {
  const prev = db().books[book.id]
  st().put('books', withStatusDefaults(book, prev))
  if (isNew) createNote(book.id, book.templateId)
  checkBookRewards(book.id)
}

export function patchBook(id: string, patch: Partial<Book>) {
  const prev = db().books[id]
  if (!prev) return
  st().put('books', withStatusDefaults({ ...prev, ...patch }, prev))
  checkBookRewards(id)
}

export const setStatus = (id: string, status: BookStatus) => patchBook(id, { status })

/** 책과 그에 딸린 노트·블록·세션을 함께 지운다. 이미 받은 스탬프는 회수하지 않는다. */
export function deleteBook(id: string) {
  const d = db()
  alive(d.blocks).filter((b) => b.bookId === id).forEach((b) => st().remove('blocks', b.id))
  alive(d.notes).filter((n) => n.bookId === id).forEach((n) => st().remove('notes', n.id))
  alive(d.sessions).filter((s) => s.bookId === id).forEach((s) => st().remove('sessions', s.id))
  st().remove('books', id)
}

// ── 노트 · 블록 ──────────────────────────────────────────────
export const noteIdOf = (bookId: string) => `note:${bookId}`

export const blankBlock = (bookId: string, phase: Phase, type: BlockType, order: number, label = '', hint = ''): Omit<ReadingBlock, 'updatedAt'> => ({
  id: uid(), noteId: noteIdOf(bookId), bookId, phase, type, order, label, hint, html: '', page: '',
  items: type === 'checklist' ? [{ id: uid(), text: '', done: false }] : [],
  rows: type === 'table' ? [['', ''], ['', '']] : [],
  url: '', assetId: '', sticker: type === 'sticker' ? 'deco:star' : '',
})

function seedBlocks(bookId: string, seeds: TemplateSeed[], startOrder = 0) {
  st().putMany('blocks', seeds.map((s, i) => blankBlock(bookId, s.phase, s.type, startOrder + i, s.label ?? '', s.hint ?? '')))
}

export function createNote(bookId: string, templateId: string) {
  const id = noteIdOf(bookId)
  if (db().notes[id] && !db().notes[id].deleted) return
  st().put('notes', { id, bookId, templateId, createdAt: nowIso() })
  seedBlocks(bookId, findTemplate(templateId).seeds)
}

export const blocksOf = (bookId: string, blocks = db().blocks) =>
  alive(blocks).filter((b) => b.bookId === bookId).sort((a, b) => a.order - b.order)

export function addBlock(bookId: string, phase: Phase, type: BlockType, afterId?: string): string {
  const list = blocksOf(bookId).filter((b) => b.phase === phase)
  const idx = afterId ? list.findIndex((b) => b.id === afterId) : list.length - 1
  const prev = list[idx]?.order ?? 0
  const next = list[idx + 1]?.order ?? prev + 2
  const block = blankBlock(bookId, phase, type, list.length ? (prev + next) / 2 : 0)
  st().put('blocks', block)
  touchNote(bookId)
  return block.id
}

export function updateBlock(id: string, patch: Partial<ReadingBlock>) {
  const cur = db().blocks[id]
  if (!cur) return
  st().put('blocks', { ...cur, ...patch })
  checkBookRewards(cur.bookId)
}

export function deleteBlock(id: string) {
  st().remove('blocks', id)
}

export function moveBlock(id: string, dir: -1 | 1) {
  const cur = db().blocks[id]
  if (!cur) return
  const list = blocksOf(cur.bookId).filter((b) => b.phase === cur.phase)
  const i = list.findIndex((b) => b.id === id)
  const other = list[i + dir]
  if (!other) return
  st().put('blocks', { ...cur, order: other.order })
  st().put('blocks', { ...other, order: cur.order })
}

function touchNote(bookId: string) {
  const n = db().notes[noteIdOf(bookId)]
  if (n) st().put('notes', { ...n })
}

/** 다른 템플릿의 항목을 현재 노트 뒤에 덧붙인다 (기존 기록은 그대로). */
export function appendTemplate(bookId: string, templateId: string) {
  const max = Math.max(0, ...blocksOf(bookId).map((b) => b.order))
  seedBlocks(bookId, findTemplate(templateId).seeds, max + 1)
  toast('템플릿 항목을 추가했어요')
}

/** 현재 노트의 구조(항목 종류·제목·순서)를 나만의 템플릿으로 저장한다. 내용은 담지 않는다. */
export function saveNoteAsTemplate(bookId: string, name: string) {
  const seeds: TemplateSeed[] = blocksOf(bookId).map((b) => ({ phase: b.phase, type: b.type, label: b.label, hint: b.hint }))
  st().put('templates', { id: 'tpl-user-' + uid(), name, description: '내가 만든 템플릿', seeds })
  toast(`'${name}' 템플릿을 저장했어요`)
}

// ── 독서 세션 ────────────────────────────────────────────────
export function addSession(input: { bookId: string; startedAt: string; endedAt: string; seconds: number; toPage: number; manual: boolean }): ReadingSession {
  const book = db().books[input.bookId]
  const fromPage = book?.currentPage ?? 0
  const session = { id: uid(), fromPage, ...input }
  st().put('sessions', session)
  const saved = db().sessions[session.id]
  if (book) {
    const patch: Partial<Book> = {}
    if (input.toPage > 0) patch.currentPage = book.totalPages ? Math.min(input.toPage, book.totalPages) : input.toPage
    if (book.status === 'want' || book.status === 'paused') patch.status = 'reading'
    if (Object.keys(patch).length) patchBook(book.id, patch)
  }
  rewardSession(saved)
  checkBookRewards(input.bookId)
  return saved
}

export const sessionSeconds = (bookId: string, sessions = db().sessions) =>
  alive(sessions).filter((s) => s.bookId === bookId).reduce((n, s) => n + s.seconds, 0)

// ── 설정 ────────────────────────────────────────────────────
export const DEFAULT_STORE: { id: string; storeName: string; placements: Record<string, string> } = { id: 'store', storeName: 'BOOK MART', placements: {} }
export const DEFAULT_USER: { id: string; nickname: string; bookshelfView: 'shelf' | 'list' } = { id: 'user', nickname: '', bookshelfView: 'shelf' }
export const storeSettings = (t = db().storeSettings) => ({ ...DEFAULT_STORE, ...(t.store ?? {}) })
export const userSettings = (t = db().userSettings) => ({ ...DEFAULT_USER, ...(t.user ?? {}) })
export const patchStoreSettings = (p: Partial<typeof DEFAULT_STORE>) => st().put('storeSettings', { ...storeSettings(), ...p })
export const patchUserSettings = (p: Partial<typeof DEFAULT_USER>) => st().put('userSettings', { ...userSettings(), ...p })
