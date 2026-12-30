import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cover, Empty, Icon, StatusTag } from '../components/ui'
import { BLOCK_NAME } from '../data/templates'
import { useStore } from '../lib/store'
import { alive, fmtDate, stripHtml } from '../lib/util'
import type { ReadingBlock } from '../types'

const filled = (b: ReadingBlock) => !!(stripHtml(b.html) || b.items.some((i) => i.text.trim()) || b.rows.some((r) => r.join('').trim()) || b.assetId)

export default function Notes() {
  const db = useStore((s) => s.db)
  const [view, setView] = useState<'books' | 'quotes'>('books')
  const [q, setQ] = useState('')

  const perBook = useMemo(() => {
    const map = new Map<string, ReadingBlock[]>()
    for (const b of alive(db.blocks)) {
      if (!filled(b)) continue
      const book = db.books[b.bookId]
      if (!book || book.deleted) continue
      if (!map.has(b.bookId)) map.set(b.bookId, [])
      map.get(b.bookId)!.push(b)
    }
    return [...map.entries()]
      .map(([bookId, blocks]) => ({ book: db.books[bookId], blocks: blocks.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }))
      .sort((a, b) => b.blocks[0].updatedAt.localeCompare(a.blocks[0].updatedAt))
  }, [db.blocks, db.books])

  const k = q.trim().toLowerCase()
  const books = perBook.filter((x) => !k || x.book.title.toLowerCase().includes(k) || x.blocks.some((b) => (b.label + ' ' + stripHtml(b.html)).toLowerCase().includes(k)))
  const quotes = perBook.flatMap((x) => x.blocks.filter((b) => b.type === 'quote' && stripHtml(b.html)).map((b) => ({ b, book: x.book })))
    .filter((x) => !k || (stripHtml(x.b.html) + x.book.title).toLowerCase().includes(k))
    .sort((a, b) => b.b.updatedAt.localeCompare(a.b.updatedAt))
  const emptyBooks = alive(db.books).filter((b) => !perBook.some((x) => x.book.id === b.id) && b.status !== 'want')

  return (
    <div>
      <div className="page-head">
        <div className="grow">
          <h1 className="page-title">독서 기록</h1>
          <p className="page-sub">책마다 한 권씩, 천천히 쌓이는 노트</p>
        </div>
        <Link className="btn primary" to="/books"><Icon name="pencil" />기록할 책 고르기</Link>
      </div>

      <div className="filters">
        <div className="seg">
          <button className={view === 'books' ? 'on' : ''} onClick={() => setView('books')}>책별 노트</button>
          <button className={view === 'quotes' ? 'on' : ''} onClick={() => setView('quotes')}>문장 모음 <span className="mono small">{quotes.length}</span></button>
        </div>
        <div className="search"><Icon name="search" /><input className="input" placeholder="기록 내용 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="기록 검색" /></div>
      </div>

      {!perBook.length ? (
        <div className="sheet"><Empty character="sandwich" title="아직 남긴 기록이 없어요. 책을 골라 한 줄부터 적어 볼까요?"><Link className="btn primary" to="/books">책장으로</Link></Empty></div>
      ) : view === 'books' ? (
        <div className="stack">
          {books.map(({ book, blocks }) => (
            <Link key={book.id} to={`/books/${book.id}`} className="sheet pad" style={{ textDecoration: 'none', display: 'grid', gridTemplateColumns: '64px 1fr', gap: 16 }}>
              <div style={{ fontSize: 8 }}><Cover book={book} /></div>
              <div style={{ minWidth: 0 }}>
                <div className="row wrap" style={{ gap: 8 }}>
                  <b style={{ fontSize: 16 }}>{book.title}</b>
                  <StatusTag status={book.status} />
                  <span className="grow" />
                  <span className="mono small muted">기록 {blocks.length} · {fmtDate(blocks[0].updatedAt)}</span>
                </div>
                <div className="muted small">{book.author}</div>
                <div className="memo-list" style={{ marginTop: 4 }}>
                  {blocks.slice(0, 2).map((b) => (
                    <div key={b.id} className="memo">
                      <span className="eyebrow">{b.label || BLOCK_NAME[b.type]}</span>
                      <p>{stripHtml(b.html) || b.items.map((i) => i.text).filter(Boolean).join(' · ') || (b.assetId ? '이미지' : b.rows.flat().filter(Boolean).join(' · '))}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Link>
          ))}
          {!books.length && <div className="sheet"><Empty character="donut" title="찾는 기록이 없어요" /></div>}
          {!k && emptyBooks.length > 0 && (
            <div>
              <div className="eyebrow" style={{ margin: '10px 0 8px' }}>아직 노트가 비어 있는 책</div>
              <div className="row wrap">
                {emptyBooks.map((b) => <Link key={b.id} to={`/books/${b.id}`} className="chip" style={{ textDecoration: 'none' }}>{b.title}</Link>)}
              </div>
            </div>
          )}
        </div>
      ) : quotes.length ? (
        <div className="stack">
          {quotes.map(({ b, book }) => (
            <Link key={b.id} to={`/books/${book.id}`} className="sheet pad" style={{ textDecoration: 'none', borderLeft: '6px solid var(--pink)' }}>
              <p style={{ fontSize: 17, lineHeight: 1.7 }}>“{stripHtml(b.html)}”</p>
              <div className="small muted" style={{ marginTop: 6 }}>{book.title}{book.author ? ` · ${book.author}` : ''}{b.page ? <span className="mono"> · p.{b.page}</span> : null}</div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="sheet"><Empty character="peach" title="옮겨 적은 문장이 여기에 모여요" /></div>
      )}
    </div>
  )
}
