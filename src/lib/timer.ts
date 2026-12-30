import { create } from 'zustand'

/** 진행 중인 독서 세션. 페이지를 옮기거나 새로고침해도 이어지도록 localStorage 에 둔다. */
const KEY = 'bookmart:timer'

interface TimerState {
  bookId: string | null
  characterId: string | null
  startedAt: string | null
  /** 일시 정지 전까지 쌓인 초 */
  banked: number
  /** 달리는 중이면 마지막으로 재개한 시각(ms) */
  resumedAt: number | null
}
const empty: TimerState = { bookId: null, characterId: null, startedAt: null, banked: 0, resumedAt: null }

const load = (): TimerState => {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return empty }
}

export const useTimer = create<TimerState>(() => load())
useTimer.subscribe((s) => localStorage.setItem(KEY, JSON.stringify(s)))

export const elapsed = (s: TimerState = useTimer.getState()) =>
  s.banked + (s.resumedAt ? (Date.now() - s.resumedAt) / 1000 : 0)

export const timer = {
  start: (bookId: string, characterId: string) =>
    useTimer.setState({ bookId, characterId, startedAt: new Date().toISOString(), banked: 0, resumedAt: Date.now() }),
  pause: () => useTimer.setState((s) => ({ banked: elapsed(s), resumedAt: null })),
  resume: () => useTimer.setState({ resumedAt: Date.now() }),
  clear: () => useTimer.setState(empty),
}
