export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export const nowIso = () => new Date().toISOString()

const pad = (n: number) => String(n).padStart(2, '0')

/** 로컬 시간대 기준 YYYY-MM-DD */
export const dayKey = (d: Date | string = new Date()) => {
  const x = typeof d === 'string' ? new Date(d) : d
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}

export const fmtDate = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(+d)) return iso
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

export const fmtDateTime = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${fmtDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const fmtDuration = (seconds: number) => {
  const m = Math.round(seconds / 60)
  if (m < 1) return seconds > 0 ? '1분 미만' : '0분'
  const h = Math.floor(m / 60)
  return h ? `${h}시간 ${m % 60}분` : `${m}분`
}

export const fmtClock = (seconds: number) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

export const stripHtml = (html: string) =>
  (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()

export const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

export function debounce<T extends (...a: any[]) => void>(fn: T, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined
  const run = (...a: Parameters<T>) => {
    clearTimeout(t)
    t = setTimeout(() => { t = undefined; fn(...a) }, ms)
  }
  run.flush = (...a: Parameters<T>) => { if (t) { clearTimeout(t); t = undefined; fn(...a) } }
  return run
}

/** 삭제되지 않은 행만 배열로 */
export function alive<T extends { deleted?: boolean }>(rec: Record<string, T>): T[] {
  return Object.values(rec).filter((r) => !r.deleted)
}
