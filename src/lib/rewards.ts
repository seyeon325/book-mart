import { REWARD, REWARD_LABEL } from '../config/rewards'
import { CHARACTERS } from '../data/characters'
import type { Character, ReadingSession, RewardReason, Tables } from '../types'
import { db, toast, useStore } from './store'
import { alive, dayKey, nowIso, stripHtml } from './util'

/**
 * 스탬프 규칙
 *  - 거래(RewardTransaction)의 id 가 곧 "무엇에 대한 보상인지"를 나타내는 고유 키다.
 *    예) earn:note:<bookId>  → 같은 책의 노트를 아무리 고쳐도 한 번만 지급된다.
 *    여러 기기에서 동시에 조건을 채워도 같은 id 로 합쳐지므로 중복 지급이 없다.
 *  - 잔액은 거래 내역의 합으로만 계산한다. 유효기간·페널티 없음.
 */
export const stampBalance = (t: Tables['rewards']) =>
  alive(t).reduce((n, r) => n + (r.kind === 'earn' ? r.amount : -r.amount), 0)

export const totalEarned = (t: Tables['rewards']) =>
  alive(t).filter((r) => r.kind === 'earn').reduce((n, r) => n + r.amount, 0)

function earnedToday(reason: RewardReason) {
  const today = dayKey()
  return alive(db().rewards).filter((r) => r.kind === 'earn' && r.reason === reason && dayKey(r.createdAt) === today).length
}

function earn(reason: RewardReason, refId: string, amount: number, detail: string, silent = false): boolean {
  const id = `earn:${reason}:${refId}`
  if (db().rewards[id]) return false
  useStore.getState().put('rewards', {
    id, kind: 'earn', reason, amount, refId, label: `${REWARD_LABEL[reason]}${detail ? ' · ' + detail : ''}`, createdAt: nowIso(),
  })
  if (!silent) toast(`스탬프 +${amount}  ${REWARD_LABEL[reason]}`, 'stamp')
  return true
}

/** 책 한 권의 기록 분량(글자 수). 보상 여부 판단에만 쓰고 차등 지급에는 쓰지 않는다. */
export function noteChars(bookId: string): number {
  let n = 0
  for (const b of alive(db().blocks)) {
    if (b.bookId !== bookId) continue
    n += stripHtml(b.html).length
    n += b.items.reduce((a, i) => a + i.text.trim().length, 0)
    n += b.rows.reduce((a, r) => a + r.join('').trim().length, 0)
  }
  return n
}

/** 책과 관련된 보상 조건을 다시 확인한다. 몇 번을 호출해도 결과는 같다. */
export function checkBookRewards(bookId: string) {
  const d = db()
  const book = d.books[bookId]
  if (!book || book.deleted) return
  const has = (reason: string) => !!d.rewards[`earn:${reason}:${bookId}`]

  if (book.status === 'reading' && !has('start') && earnedToday('start') < REWARD.maxStartRewardsPerDay) {
    earn('start', bookId, REWARD.start, book.title)
  }
  const chars = noteChars(bookId)
  if (!has('note') && chars >= REWARD.minNoteChars) {
    earn('note', bookId, REWARD.note, book.title)
  }
  // 완독 보상은 실제로 읽은 흔적(읽기 시작 + 세션 또는 노트)이 있는 책에만 지급한다.
  if (book.status === 'done' && !has('finish')) {
    const started = !!db().rewards[`earn:start:${bookId}`]
    const hasSession = alive(d.sessions).some((s) => s.bookId === bookId)
    if (started && (hasSession || chars >= REWARD.minNoteChars)) earn('finish', bookId, REWARD.finish, book.title)
  }
}

export function rewardSession(s: ReadingSession): boolean {
  if (s.seconds < REWARD.minSessionSeconds) return false
  if (earnedToday('session') >= REWARD.maxRewardedSessionsPerDay) return false
  const title = db().books[s.bookId]?.title ?? ''
  return earn('session', s.id, REWARD.session, title)
}

export function grantSampleStamps() {
  earn('sample', 'once', REWARD.sampleStamps, '', true)
}

export const discoveredIds = (t: Tables['collections']) => new Set(alive(t).map((c) => c.characterId))

/** 처음 함께하는 캐릭터(점장)를 등록한다. */
export function ensureStarter() {
  const id = REWARD.starterCharacter
  if (!db().collections[id]) {
    useStore.getState().put('collections', { id, characterId: id, discoveredAt: nowIso() })
  }
}

export type DiscoverResult = { ok: true; character: Character } | { ok: false; reason: 'stamps' | 'complete' }

/** 스탬프를 사용해 아직 만나지 않은 캐릭터 1종을 발견한다. */
export function discoverCharacter(): DiscoverResult {
  const d = db()
  const found = discoveredIds(d.collections)
  const pool = CHARACTERS.filter((c) => !found.has(c.id))
  if (!pool.length) return { ok: false, reason: 'complete' }
  if (stampBalance(d.rewards) < REWARD.discoverCost) return { ok: false, reason: 'stamps' }
  const pick = pool[Math.floor(Math.random() * pool.length)]
  const at = nowIso()
  const st = useStore.getState()
  st.put('collections', { id: pick.id, characterId: pick.id, discoveredAt: at })
  st.put('rewards', {
    id: `spend:discover:${pick.id}`, kind: 'spend', reason: 'discover', amount: REWARD.discoverCost,
    refId: pick.id, label: `${REWARD_LABEL.discover} · ${pick.name}`, createdAt: at,
  })
  return { ok: true, character: pick }
}
