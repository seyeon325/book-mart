import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BookForm from '../components/BookForm'
import NoteEditor from '../components/NoteEditor'
import { BookReceipt, ReceiptShot } from '../components/Receipt'
import { Cover, Empty, Icon, Modal, Progress, progressOf, Stars, STATUS, STATUS_ORDER } from '../components/ui'
import { blocksOf, createNote, deleteBook, findTemplate, noteIdOf, patchBook, setStatus } from '../lib/actions'
import { toast, useStore } from '../lib/store'
import { alive, fmtDate, fmtDateTime, fmtDuration, stripHtml } from '../lib/util'

type Tab = 'note' | 'sessions' | 'receipt'

export default function BookDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const book = useStore((s) => s.db.books[id])
  const note = useStore((s) => s.db.notes[noteIdOf(id)])
  const sessionsRec = useStore((s) => s.db.sessions)
  const blocksRec = useStore((s) => s.db.blocks)
  const [editing, setEditing] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const tab = (params.get('tab') as Tab) || 'note'
  const setTab = (t: Tab) => setParams(t === 'note' ? {} : { tab: t }, { replace: true })

  const sessions = useMemo(() => alive(sessionsRec).filter((s) => s.bookId === id).sort((a, b) => b.endedAt.localeCompare(a.endedAt)), [sessionsRec, id])
  const quotes = useMemo(() => blocksOf(id, blocksRec).filter((b) => b.type === 'quote' && stripHtml(b.html)), [blocksRec, id])

  if (!book || book.deleted)
    return <div className="sheet"><Empty character="cookie" title="이 책은 책장에 없어요"><Link className="btn" to="/books">책장으로</Link></Empty></div>

  const seconds = sessions.reduce((n, s) => n + s.seconds, 0)
  const pct = progressOf(book)
  const setPage = (v: string) => {
    const n = Math.max(0, parseInt(v, 10) || 0)
    patchBook(book.id, { currentPage: book.totalPages ? Math.min(n, book.totalPages) : n })
  }

  return (
    <div>
      <Link to="/books" className="btn ghost sm" style={{ marginBottom: 12, marginLeft: -8 }}><Icon name="back" />나의 책장</Link>

      <div className="detail-head">
        <Cover book={book} />
        <div className="stack" style={{ gap: 12, minWidth: 0 }}>
          <div>
            <h1>{book.title}</h1>
            <div className="muted">{book.author}</div>
          </div>
          <div className="meta-line">
            {book.publisher && <span>{book.publisher}</span>}
            {book.publishedDate && <span>{book.publishedDate}</span>}
            {book.genre && <span>{book.genre}</span>}
            {book.isbn && <span>ISBN {book.isbn}</span>}
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            {STATUS_ORDER.map((s) => (
              <button key={s} className={'chip' + (book.status === s ? ' on' : '')} onClick={() => setStatus(book.id, s)} aria-pressed={book.status === s}>{STATUS[s]}</button>
            ))}
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            <Stars value={book.rating} onChange={(n) => patchBook(book.id, { rating: n })} />
            {book.tags.map((t) => <span key={t} className="tag pink">{t}</span>)}
          </div>
        </div>

        <div className="detail-extra sheet pad" style={{ gridColumn: '1 / -1' }}>
          <div className="row wrap" style={{ gap: 18, alignItems: 'flex-end' }}>
            <div className="grow" style={{ minWidth: 220 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="eyebrow">Progress · 독서 진행률</span>
                <span className="mono small">{pct}%</span>
              </div>
              <Progress value={pct} />
            </div>
            <label className="row small" style={{ gap: 6 }}>
              <span className="muted">읽은 페이지</span>
              <input className="input page-in" type="number" min={0} max={book.totalPages || undefined} value={book.currentPage || ''} onChange={(e) => setPage(e.target.value)} aria-label="현재 읽은 페이지" />
              <span className="mono muted">/ {book.totalPages || '—'}</span>
            </label>
          </div>
          <hr className="dash" />
          <div className="row wrap" style={{ gap: 18 }}>
            <div className="kv grow">
              <div><span>시작일</span><b className="mono">{fmtDate(book.startedAt) || '—'}</b></div>
              <div><span>완료일</span><b className="mono">{fmtDate(book.finishedAt) || '—'}</b></div>
              <div><span>누적 독서 시간</span><b>{fmtDuration(seconds)}</b></div>
              <div><span>독서 세션</span><b className="mono">{sessions.length}</b></div>
            </div>
            <div className="row wrap">
              <Link className="btn primary" to={`/session?book=${book.id}`}><Icon name="play" />독서 시작</Link>
              <button className="btn" onClick={() => setEditing(true)}><Icon name="edit" />수정</button>
              <button className="btn danger" onClick={() => setConfirmDel(true)}><Icon name="trash" />삭제</button>
            </div>
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'note'} className={tab === 'note' ? 'on' : ''} onClick={() => setTab('note')}>독서노트</button>
        <button role="tab" aria-selected={tab === 'sessions'} className={tab === 'sessions' ? 'on' : ''} onClick={() => setTab('sessions')}>독서 세션 {sessions.length > 0 && <span className="mono small">{sessions.length}</span>}</button>
        <button role="tab" aria-selected={tab === 'receipt'} className={tab === 'receipt' ? 'on' : ''} onClick={() => setTab('receipt')}>완독 영수증</button>
      </div>

      {tab === 'note' && (
        note && !note.deleted ? <NoteEditor bookId={book.id} /> : (
          <div className="sheet"><Empty character="creambread" title="이 책의 독서노트가 아직 없어요">
            <button className="btn primary" onClick={() => createNote(book.id, book.templateId)}>{findTemplate(book.templateId).name} 템플릿으로 시작</button>
          </Empty></div>
        )
      )}

      {tab === 'sessions' && (
        <div className="sheet pad" style={{ maxWidth: 820, margin: '0 auto' }}>
          {sessions.length ? sessions.map((s) => (
            <div key={s.id} className="sess-row">
              <span className="mono small">{fmtDateTime(s.endedAt)}</span>
              <span>{s.manual && !s.seconds ? '시간 기록 없음' : fmtDuration(s.seconds)}{s.manual && <span className="muted small"> · 직접 기록</span>}</span>
              <span className="mono small muted">{s.toPage ? `p.${s.fromPage} → ${s.toPage}` : ''}</span>
              <button className="btn sm ghost icon" aria-label="세션 기록 삭제" onClick={() => { useStore.getState().remove('sessions', s.id); toast('세션 기록을 지웠어요') }}><Icon name="trash" /></button>
            </div>
          )) : <Empty character="coffee" title="아직 독서 세션이 없어요"><Link className="btn primary" to={`/session?book=${book.id}`}><Icon name="play" />독서 시작</Link></Empty>}
        </div>
      )}

      {tab === 'receipt' && (
        book.status === 'done' ? (
          <div className="report-grid">
            <ReceiptShot filename={`book-mart-${book.title}`}><BookReceipt book={book} /></ReceiptShot>
            <div className="sheet pad stack">
              <div className="section-title">영수증에 담을 말</div>
              <label className="field"><span>한 줄 감상</span>
                <textarea className="input" rows={2} value={book.oneLine} onChange={(e) => patchBook(book.id, { oneLine: e.target.value })} placeholder="이 책을 한 줄로 남긴다면" />
              </label>
              <label className="field"><span>대표 문장</span>
                <textarea className="input" rows={3} value={book.bestQuote} onChange={(e) => patchBook(book.id, { bestQuote: e.target.value })} placeholder="비워 두면 노트의 첫 인용문이 들어가요" />
              </label>
              {quotes.length > 0 && (
                <div>
                  <div className="field"><span>노트에서 고르기</span></div>
                  <div className="memo-list">
                    {quotes.map((q) => (
                      <button key={q.id} className="memo plain-input" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => patchBook(book.id, { bestQuote: stripHtml(q.html) })}>
                        <p style={{ color: 'var(--ink)' }}>“{stripHtml(q.html)}”</p>
                        {q.page && <span className="when">p.{q.page}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="sheet"><Empty character="pudding" title="완독하면 이 책의 영수증이 발행돼요">
            <button className="btn mint" onClick={() => setStatus(book.id, 'done')}><Icon name="check" />완독으로 표시</button>
          </Empty></div>
        )
      )}

      {editing && <BookForm book={book} onClose={() => setEditing(false)} />}
      {confirmDel && (
        <Modal
          title="책을 삭제할까요?" onClose={() => setConfirmDel(false)}
          footer={<><button className="btn ghost" onClick={() => setConfirmDel(false)}>취소</button><button className="btn danger" onClick={() => { deleteBook(book.id); toast('책을 책장에서 뺐어요'); nav('/books') }}><Icon name="trash" />삭제</button></>}
        >
          <p><b>{book.title}</b>과(와) 이 책의 독서노트, 세션 기록이 함께 지워져요. 이미 받은 스탬프는 그대로 남아요.</p>
        </Modal>
      )}
    </div>
  )
}
