export type ID = string

/** 모든 저장 행의 공통 필드. deleted 는 동기화를 위한 소프트 삭제 표시. */
export interface Row {
  id: ID
  updatedAt: string
  deleted?: boolean
}

export type BookStatus = 'want' | 'reading' | 'done' | 'paused'

export interface Book extends Row {
  title: string
  author: string
  coverAssetId?: string
  coverUrl?: string
  publisher: string
  publishedDate: string
  isbn: string
  genre: string
  totalPages: number
  currentPage: number
  startedAt: string
  finishedAt: string
  rating: number
  tags: string[]
  status: BookStatus
  templateId: string
  createdAt: string
  /** 완독 영수증용 */
  oneLine: string
  bestQuote: string
}

export interface ReadingNote extends Row {
  bookId: ID
  templateId: string
  createdAt: string
}

export type Phase = 'before' | 'during' | 'after'

export type BlockType =
  | 'heading' | 'paragraph' | 'quote' | 'page' | 'image' | 'thought' | 'insight'
  | 'question' | 'checklist' | 'table' | 'link' | 'divider' | 'sticker'

export interface CheckItem { id: ID; text: string; done: boolean }

export interface ReadingBlock extends Row {
  noteId: ID
  bookId: ID
  phase: Phase
  type: BlockType
  order: number
  /** 가이드 제목 (예: "책을 선택한 이유"). 자유롭게 수정·삭제 가능 */
  label: string
  hint: string
  html: string
  page: string
  items: CheckItem[]
  rows: string[][]
  url: string
  assetId: string
  sticker: string
}

export interface ReadingSession extends Row {
  bookId: ID
  startedAt: string
  endedAt: string
  seconds: number
  fromPage: number
  toPage: number
  manual: boolean
}

export interface TemplateSeed {
  phase: Phase
  type: BlockType
  label?: string
  hint?: string
}

export interface Template extends Row {
  name: string
  description: string
  seeds: TemplateSeed[]
  builtIn?: boolean
}

export interface UserCollection extends Row {
  characterId: string
  discoveredAt: string
}

export type RewardReason = 'start' | 'session' | 'note' | 'finish' | 'discover' | 'sample'

export interface RewardTransaction extends Row {
  kind: 'earn' | 'spend'
  reason: RewardReason
  amount: number
  refId: string
  label: string
  createdAt: string
}

export interface StoreSettings extends Row {
  storeName: string
  /** characterId → slotId. 비어 있으면 캐릭터 기본 자리 사용 (2차: 자유 꾸미기) */
  placements: Record<string, string>
}

export interface UserSettings extends Row {
  nickname: string
  bookshelfView: 'shelf' | 'list'
}

export interface Tables {
  books: Record<ID, Book>
  notes: Record<ID, ReadingNote>
  blocks: Record<ID, ReadingBlock>
  sessions: Record<ID, ReadingSession>
  templates: Record<ID, Template>
  collections: Record<ID, UserCollection>
  rewards: Record<ID, RewardTransaction>
  storeSettings: Record<ID, StoreSettings>
  userSettings: Record<ID, UserSettings>
}
export type TableName = keyof Tables

export type CharacterCategory = 'meal' | 'warm' | 'dessert' | 'drink' | 'snack'

export interface Character {
  id: string
  no: number
  name: string
  category: CharacterCategory
  /** src/assets/characters/{image}.svg|png */
  image: string
  personality: string
  hobby: string
  intro: string
  /** 클릭 시 말풍선 대사 */
  lines: { hi: string; read: string; rest: string }
  /** 편의점 기본 배치 자리 */
  slot: string
}
