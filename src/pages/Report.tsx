import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookReceipt, periodLabel, ReceiptShot, SummaryReceipt, summarize, type Period } from '../components/Receipt'
import { Empty, Icon } from '../components/ui'
import { useStore } from '../lib/store'
import { alive, fmtDuration } from '../lib/util'

export default function Report() {
  const db = useStore((s) => s.db)
  const today = new Date()
  const [period, setPeriod] = useState<Period>({ kind: 'month', year: today.getFullYear(), month: today.getMonth() + 1 })
  const s = useMemo(() => summarize(db, period), [db, period])
  const done = useMemo(() => alive(db.books).filter((b) => b.status === 'done').sort((a, b) => (b.finishedAt || '').localeCompare(a.finishedAt || '')), [db.books])

  const shift = (d: number) =>
    setPeriod((p) => {
      if (p.kind === 'year') return { ...p, year: p.year + d }
      const m = p.month - 1 + d
      return { ...p, year: p.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 + 1 }
    })
  const isNow = period.year === today.getFullYear() && (period.kind === 'year' || period.month === today.getMonth() + 1)

  return (
    <div>
      <div className="page-head">
        <div className="grow">
          <h1 className="page-title">독서 결산</h1>
          <p className="page-sub">읽은 만큼, 딱 그만큼만 정리해요</p>
        </div>
      </div>

      <div className="filters">
        <div className="seg">
          <button className={period.kind === 'month' ? 'on' : ''} onClick={() => setPeriod((p) => ({ ...p, kind: 'month' }))}>월별</button>
          <button className={period.kind === 'year' ? 'on' : ''} onClick={() => setPeriod((p) => ({ ...p, kind: 'year' }))}>연간</button>
        </div>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn sm icon" onClick={() => shift(-1)} aria-label="이전"><Icon name="back" /></button>
          <b className="mono" style={{ minWidth: 84, textAlign: 'center', fontSize: 16 }}>{periodLabel(period)}</b>
          <button className="btn sm icon" onClick={() => shift(1)} disabled={isNow} aria-label="다음"><span style={{ transform: 'scaleX(-1)', display: 'grid' }}><Icon name="back" /></span></button>
        </div>
      </div>

      <div className="report-grid">
        <ReceiptShot filename={`book-mart-${periodLabel(period)}`} tone="blue"><SummaryReceipt period={period} /></ReceiptShot>
        <div className="stack">
          <div className="sheet pad">
            <div className="kv">
              <div><span>읽은 책</span><b className="big-num">{s.readCount}</b></div>
              <div><span>완독한 책</span><b className="big-num">{s.finished.length}</b></div>
              <div><span>독서 시간</span><b style={{ fontSize: 20 }}>{fmtDuration(s.seconds)}</b></div>
              <div><span>독서 기록</span><b className="big-num">{s.noteCount}</b></div>
              <div><span>새로 만난 친구</span><b className="big-num">{s.characters.length}</b></div>
            </div>
          </div>
          <div className="sheet pad">
            <div className="section-title" style={{ marginBottom: 6 }}>기억에 남는 문장</div>
            {s.quotes.length ? (
              <div className="memo-list">
                {s.quotes.slice(0, 5).map((q) => (
                  <Link key={q.id} to={`/books/${q.bookId}`} className="memo">
                    <p style={{ color: 'var(--ink)', fontSize: 15 }}>“{q.html.replace(/<[^>]+>/g, ' ').trim()}”</p>
                    <span className="when">{db.books[q.bookId]?.title}{q.page ? ` · p.${q.page}` : ''}</span>
                  </Link>
                ))}
              </div>
            ) : <p className="hand">이 기간에 옮겨 적은 문장은 아직 없어요.</p>}
          </div>
        </div>
      </div>

      <div className="page-head" style={{ marginTop: 44 }}>
        <div className="grow">
          <h2 className="page-title" style={{ fontSize: 22 }}>완독 영수증</h2>
          <p className="page-sub">다 읽은 책마다 한 장씩 발행돼요</p>
        </div>
      </div>
      {done.length ? (
        <div className="receipt-list">
          {done.map((b, i) => (
            <div key={b.id} className="stack" style={{ alignItems: 'center', gap: 8 }}>
              <ReceiptShot filename={`book-mart-${b.title}`} tone={['', 'pink', 'blue'][i % 3]}><BookReceipt book={b} /></ReceiptShot>
              <Link className="small" to={`/books/${b.id}?tab=receipt`}>한 줄 감상 · 대표 문장 고치기</Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="sheet"><Empty character="pudding" title="완독한 책이 생기면 영수증이 여기에 모여요" /></div>
      )}
    </div>
  )
}
