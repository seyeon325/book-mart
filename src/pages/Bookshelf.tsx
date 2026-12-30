import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BookForm from '../components/BookForm'
import { Cover, Empty, Icon, Progress, progressOf, Stars, STATUS, STATUS_ORDER, StatusTag } from '../components/ui'
import { hasSample, loadSample } from '../data/sample'
import { patchUserSettings, userSettings } from '../lib/actions'
import { useStore } from '../lib/store'
import { alive } from '../lib/util'
import type { Book, BookStatus } from '../types'

type Sort = 'recent' | 'title' | 'author' | 'rating' | 'progress'
const SORTS: Record<Sort, string> = { recent: '최근 수정순', title: '제목순', author: '저자순', rating: '별점순', progress: '진행률순' }

export default function Bookshelf() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const booksRec = useStore((s) => s.db.books)
  const view = useStore((s) => userSettings(s.db.userSettings).bookshelfView)
  const [status, setStatus] = useState<BookStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  const adding = params.get('add') === '1'
  const setAdding = (on: boolean) => setParams(on ? { add: '1' } : {}, { replace: true })

  const books = useMemo(() => alive(booksRec), [booksRec])
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: books.length }
    books.forEach((b) => { c[b.status] = (c[b.status] ?? 0) + 1 })
    return c
  }, [books])
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase()
    const list = books.filter((b) =>
      (status === 'all' || b.status === status) &&
      (!k || [b.title, b.author, b.isbn, b.publisher, b.genre, ...b.tags].some((x) => x.toLowerCase().includes(k))))
    const cmp: Record<Sort, (a: Book, b: Book) => number> = {
      recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      title: (a, b) => a.title.localeCompare(b.title, 'ko'),
      author: (a, b) => a.author.localeCompare(b.author, 'ko'),
      rating: (a, b) => b.rating - a.rating,
      progress: (a, b) => progressOf(b) - progressOf(a),
    }
    return list.sort(cmp[sort])
  }, [books, status, q, sort])

  return (
    <div>
      <div className="page-head">
        <div className="grow">
          <h1 className="page-title">나의 책장</h1>
          <p className="page-sub">모든 기록은 책 한 권에서 시작해요</p>
        </div>
        <button className="btn primary" onClick={() => setAdding(true)}><Icon name="plus" />책 등록</button>
      </div>

      <div className="filters">
        <button className={'chip' + (status === 'all' ? ' on' : '')} onClick={() => setStatus('all')}>전체 <span className="n">{counts.all}</span></button>
        {STATUS_ORDER.map((s) => (
          <button key={s} className={'chip' + (status === s ? ' on' : '')} onClick={() => setStatus(s)}>{STATUS[s]} <span className="n">{counts[s] ?? 0}</span></button>
        ))}
      </div>
      <div className="filters">
        <div className="search"><Icon name="search" /><input className="input" placeholder="제목, 저자, ISBN, 태그 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="책 검색" /></div>
        <span className="grow" />
        <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬">
          {(Object.keys(SORTS) as Sort[]).map((s) => <option key={s} value={s}>{SORTS[s]}</option>)}
        </select>
        <div className="seg" role="group" aria-label="보기 방식">
          <button className={view === 'shelf' ? 'on' : ''} onClick={() => patchUserSettings({ bookshelfView: 'shelf' })} aria-label="책장형"><Icon name="grid" /></button>
          <button className={view === 'list' ? 'on' : ''} onClick={() => patchUserSettings({ bookshelfView: 'list' })} aria-label="리스트형"><Icon name="list" /></button>
        </div>
      </div>

      {!books.length ? (
        <div className="sheet">
          <Empty character="dosirak" title="아직 꽂힌 책이 없어요">
            <button className="btn primary" onClick={() => setAdding(true)}><Icon name="plus" />첫 책 등록하기</button>
            {!hasSample() && <button className="btn" onClick={loadSample}>샘플로 둘러보기</button>}
          </Empty>
        </div>
      ) : !shown.length ? (
        <div className="sheet"><Empty character="donut" title="조건에 맞는 책이 없어요" /></div>
      ) : view === 'shelf' ? (
        <div className="shelf">
          {shown.map((b) => (
            <Link key={b.id} to={`/books/${b.id}`} className="shelf-item" title={`${b.title} — ${b.author}`}>
              <Cover book={b} />
              <StatusTag status={b.status} />
              <span className="pct">{b.status === 'want' ? '' : `${progressOf(b)}%`}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="sheet book-list">
          {shown.map((b) => (
            <Link key={b.id} to={`/books/${b.id}`} className="book-row">
              <Cover book={b} />
              <div style={{ minWidth: 0 }}>
                <b className="ellipsis" style={{ display: 'block' }}>{b.title}</b>
                <span className="small muted ellipsis" style={{ display: 'block' }}>{[b.author, b.publisher].filter(Boolean).join(' · ')}</span>
              </div>
              <StatusTag status={b.status} />
              <div className="hide-m"><Progress value={progressOf(b)} /><span className="mono small muted">p.{b.currentPage}{b.totalPages ? ` / ${b.totalPages}` : ''}</span></div>
              <div className="hide-m"><Stars value={b.rating} /></div>
            </Link>
          ))}
        </div>
      )}

      {adding && <BookForm onClose={() => setAdding(false)} onSaved={(id) => nav(`/books/${id}`)} />}
    </div>
  )
}
