import { useMemo, useRef, useState, type ReactNode } from 'react'
import { CHARACTER_MAP, characterImage } from '../data/characters'
import { blocksOf } from '../lib/actions'
import { toast, useStore } from '../lib/store'
import { alive, fmtDate, fmtDuration, hash, stripHtml } from '../lib/util'
import type { Book, Tables } from '../types'
import { Icon } from './ui'

/** 영수증 스타일은 독서 결과물(완독 영수증·결산)에만 쓴다. */

function Barcode({ seed }: { seed: string }) {
  const bars = useMemo(() => {
    let x = hash(seed) || 1
    const out: number[] = []
    for (let i = 0; i < 56; i++) {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0
      out.push(1 + (x % 4))
    }
    return out
  }, [seed])
  return (
    <div className="barcode" aria-hidden="true">
      {bars.map((w, i) => <i key={i} style={{ width: w, marginRight: i % 2 ? 2 : 1, opacity: i % 2 ? 1 : 0.999 }} />)}
    </div>
  )
}

/** 영수증을 PNG 이미지로 저장하는 틀 */
export function ReceiptShot({ filename, tone = '', children }: { filename: string; tone?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!ref.current) return
    setBusy(true)
    try {
      const { default: html2canvas } = await import('html2canvas')
      await document.fonts?.ready
      const canvas = await html2canvas(ref.current, { scale: 2, backgroundColor: null, useCORS: true, logging: false })
      const a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = filename.replace(/[\\/:*?"<>|]/g, '_') + '.png'
      a.click()
      toast('이미지로 저장했어요')
    } catch (e) {
      console.error(e)
      toast('이미지를 만들지 못했어요', 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="receipt-wrap">
      <div className={`receipt-shot ${tone}`} ref={ref}>{children}</div>
      <button className="btn sm" onClick={save} disabled={busy}><Icon name="download" />{busy ? '만드는 중…' : '이미지로 저장'}</button>
    </div>
  )
}

const starText = (n: number) => (n ? '★'.repeat(n) + '☆'.repeat(5 - n) : '—')
const daysBetween = (a: string, b: string) => Math.max(1, Math.round((+new Date(b) - +new Date(a)) / 86400000) + 1)

export function BookReceipt({ book }: { book: Book }) {
  const sessionsRec = useStore((s) => s.db.sessions)
  const blocksRec = useStore((s) => s.db.blocks)
  const sessions = useMemo(() => alive(sessionsRec).filter((s) => s.bookId === book.id), [sessionsRec, book.id])
  const blocks = useMemo(() => blocksOf(book.id, blocksRec), [blocksRec, book.id])
  const seconds = sessions.reduce((n, s) => n + s.seconds, 0)
  const written = blocks.filter((b) => stripHtml(b.html) || b.items.some((i) => i.text.trim()) || b.rows.some((r) => r.join('').trim()) || b.assetId)
  const quotes = blocks.filter((b) => b.type === 'quote' && stripHtml(b.html))
  const firstQuote = quotes[0]
  const quote = book.bestQuote || (firstQuote ? stripHtml(firstQuote.html) : '')
  const no = `BM-${(book.finishedAt || book.updatedAt).slice(0, 10).replace(/-/g, '')}-${String(hash(book.id) % 10000).padStart(4, '0')}`
  const hasPeriod = book.startedAt && book.finishedAt

  return (
    <div className="receipt">
      <h3>BOOK MART</h3>
      <div className="r-sub">READING RECEIPT · 완독 영수증</div>
      <hr className="r-dash" />
      <div className="r-title">{book.title}</div>
      <div className="r-kr" style={{ color: '#77766c' }}>{[book.author, book.publisher].filter(Boolean).join(' · ')}</div>
      <hr className="r-dash" />
      <div className="r-row"><span>DATE</span><span>{fmtDate(book.finishedAt) || '—'}</span></div>
      <div className="r-row"><span>RECEIPT NO.</span><span>#{no}</span></div>
      <hr className="r-dash" />
      <div className="r-row lead"><span className="r-kr">독서 기간</span><span>{hasPeriod ? `${fmtDate(book.startedAt)} – ${fmtDate(book.finishedAt)}` : '—'}</span></div>
      {hasPeriod && <div className="r-row lead"><span className="r-kr">함께한 날</span><span>{daysBetween(book.startedAt, book.finishedAt)} DAYS</span></div>}
      <div className="r-row lead"><span className="r-kr">읽은 페이지</span><span>{book.totalPages || book.currentPage || '—'} P</span></div>
      <div className="r-row lead"><span className="r-kr">누적 독서 시간</span><span className="r-kr">{seconds ? fmtDuration(seconds) : '—'}</span></div>
      <div className="r-row lead"><span className="r-kr">독서 세션</span><span>{String(sessions.length).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">작성한 기록</span><span>{String(written.length).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">옮겨 적은 문장</span><span>{String(quotes.length).padStart(2, '0')}</span></div>
      <hr className="r-solid" />
      <div className="r-total"><span>RATING</span><span>{starText(book.rating)}</span></div>
      <hr className="r-solid" />
      {quote && (<><div className="r-label">BEST LINE</div><p className="r-quote">“{quote}”</p><hr className="r-dash" /></>)}
      {book.oneLine && (<><div className="r-label">ONE LINE</div><p className="r-quote">{book.oneLine}</p><hr className="r-dash" /></>)}
      <Barcode seed={book.id} />
      <div className="r-foot" style={{ letterSpacing: 4 }}>{no.replace(/-/g, ' ')}</div>
      <div className="r-foot" style={{ marginTop: 10 }}>THANK YOU FOR READING</div>
    </div>
  )
}

export interface Period { kind: 'month' | 'year'; year: number; month: number }
export const periodLabel = (p: Period) => (p.kind === 'year' ? `${p.year}` : `${p.year}.${String(p.month).padStart(2, '0')}`)
const inPeriod = (iso: string | undefined, p: Period) => {
  if (!iso) return false
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
  return d.getFullYear() === p.year && (p.kind === 'year' || d.getMonth() + 1 === p.month)
}

export function summarize(db: Tables, p: Period) {
  const books = alive(db.books)
  const sessions = alive(db.sessions).filter((s) => inPeriod(s.endedAt, p))
  const blocks = alive(db.blocks).filter((b) => inPeriod(b.updatedAt, p) && db.books[b.bookId] && !db.books[b.bookId].deleted)
  const written = blocks.filter((b) => stripHtml(b.html) || b.items.some((i) => i.text.trim()) || b.assetId)
  const finished = books.filter((b) => b.status === 'done' && inPeriod(b.finishedAt, p)).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
  const touched = new Set<string>([...sessions.map((s) => s.bookId), ...written.map((b) => b.bookId), ...finished.map((b) => b.id), ...books.filter((b) => inPeriod(b.startedAt, p)).map((b) => b.id)])
  const quotes = written.filter((b) => b.type === 'quote').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const characters = alive(db.collections).filter((c) => inPeriod(c.discoveredAt, p) && CHARACTER_MAP[c.characterId])
  return {
    readCount: touched.size, finished, seconds: sessions.reduce((n, s) => n + s.seconds, 0), sessionCount: sessions.length,
    noteCount: written.length, quotes, characters,
  }
}

export function SummaryReceipt({ period }: { period: Period }) {
  const db = useStore((s) => s.db)
  const s = useMemo(() => summarize(db, period), [db, period])
  const label = periodLabel(period)
  const quote = s.quotes[0]
  return (
    <div className="receipt">
      <h3>{period.kind === 'year' ? 'YEAR READS' : 'MONTH READS'}</h3>
      <div className="r-sub">★ {label} {period.kind === 'year' ? '연간' : '월간'} 독서 결산 ★</div>
      <hr className="r-dash" />
      <div className="r-row"><span>PERIOD</span><span>{label}</span></div>
      <div className="r-row"><span>ISSUED</span><span>{fmtDate(new Date().toISOString())}</span></div>
      <hr className="r-dash" />
      <div className="r-row lead"><span className="r-kr">읽은 책</span><span>{String(s.readCount).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">완독한 책</span><span>{String(s.finished.length).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">독서 시간</span><span className="r-kr">{fmtDuration(s.seconds)}</span></div>
      <div className="r-row lead"><span className="r-kr">독서 세션</span><span>{String(s.sessionCount).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">독서 기록</span><span>{String(s.noteCount).padStart(2, '0')}</span></div>
      <div className="r-row lead"><span className="r-kr">새로 만난 친구</span><span>{String(s.characters.length).padStart(2, '0')}</span></div>
      {s.finished.length > 0 && (
        <>
          <hr className="r-dash" />
          <div className="r-label">FINISHED</div>
          {s.finished.map((b, i) => (
            <div className="r-row lead" key={b.id}><span className="r-kr">{String(i + 1).padStart(2, '0')} {b.title}</span><span>{b.rating ? '★' + b.rating : ''}</span></div>
          ))}
        </>
      )}
      <hr className="r-solid" />
      <div className="r-total"><span>TOTAL</span><span>{s.readCount} BOOKS</span></div>
      <hr className="r-solid" />
      {quote && (
        <>
          <div className="r-label">LINE TO REMEMBER</div>
          <p className="r-quote">“{stripHtml(quote.html)}”</p>
          <div className="r-kr" style={{ color: '#77766c', fontSize: 11.5, marginTop: 2 }}>— {db.books[quote.bookId]?.title}{quote.page ? `, p.${quote.page}` : ''}</div>
          <hr className="r-dash" />
        </>
      )}
      {s.characters.length > 0 && (
        <>
          <div className="r-label">NEW FRIENDS</div>
          <div className="found-row">{s.characters.map((c) => <img key={c.id} src={characterImage(CHARACTER_MAP[c.characterId].image)} alt={CHARACTER_MAP[c.characterId].name} />)}</div>
          <hr className="r-dash" />
        </>
      )}
      <Barcode seed={'sum' + label} />
      <div className="r-foot" style={{ letterSpacing: 4 }}>{label.replace('.', ' ')} BOOK MART</div>
      <div className="r-foot r-kr" style={{ marginTop: 10, letterSpacing: 0.5 }}>{s.readCount ? '읽어 주셔서 고맙습니다.' : '쉬어 가는 시간도 독서의 일부예요.'}</div>
    </div>
  )
}
