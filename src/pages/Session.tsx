import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CharImg, Cover, Empty, Icon, Modal } from '../components/ui'
import { REWARD } from '../config/rewards'
import { CHARACTER_MAP } from '../data/characters'
import { addSession, sessionSeconds } from '../lib/actions'
import { discoveredIds } from '../lib/rewards'
import { toast, useStore } from '../lib/store'
import { elapsed, timer, useTimer } from '../lib/timer'
import { alive, fmtClock, fmtDuration } from '../lib/util'

/** 열린 책 그림 (캐릭터 앞에 놓인다) */
const OpenBook = () => (
  <svg className="openbook" viewBox="0 0 120 60" aria-hidden="true">
    <g stroke="#292924" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M6 12q27-12 54 0q27-12 54 0v40q-27-12-54 0q-27-12-54 0z" fill="#B9D1E5" />
      <path d="M60 12v40" fill="none" />
      <path d="M18 22q15-5 30 0M18 32q15-5 30 0M72 22q15-5 30 0M72 32q15-5 30 0" fill="none" strokeWidth="2" stroke="#FFFDF6" />
    </g>
  </svg>
)

export default function Session() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const booksRec = useStore((s) => s.db.books)
  const sessionsRec = useStore((s) => s.db.sessions)
  const collections = useStore((s) => s.db.collections)
  const t = useTimer()
  const [, tick] = useState(0)
  const [pickId, setPickId] = useState(params.get('book') ?? '')
  const [ending, setEnding] = useState(false)
  const [manual, setManual] = useState(false)
  const [toPage, setToPage] = useState('')
  const [minutes, setMinutes] = useState('')

  const books = useMemo(
    () => alive(booksRec).sort((a, b) => (a.status === 'reading' ? 0 : a.status === 'done' ? 2 : 1) - (b.status === 'reading' ? 0 : b.status === 'done' ? 2 : 1) || b.updatedAt.localeCompare(a.updatedAt)),
    [booksRec],
  )
  const activeBook = t.bookId ? booksRec[t.bookId] : undefined
  const running = !!t.resumedAt

  useEffect(() => {
    if (!running) return
    const i = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(i)
  }, [running])
  // 타이머가 가리키는 책이 지워졌다면 세션을 정리한다.
  useEffect(() => { if (t.bookId && (!activeBook || activeBook.deleted)) timer.clear() }, [t.bookId, activeBook])
  useEffect(() => { if (!pickId && books[0] && books[0].status === 'reading') setPickId(books[0].id) }, [books, pickId])

  const start = () => {
    const found = [...discoveredIds(collections)].filter((id) => CHARACTER_MAP[id])
    timer.start(pickId, found[Math.floor(Math.random() * found.length)] ?? REWARD.starterCharacter)
  }
  const openEnd = () => {
    timer.pause()
    setToPage(activeBook?.currentPage ? String(activeBook.currentPage) : '')
    setEnding(true)
  }
  const finish = (goNote: boolean) => {
    if (!t.bookId || !t.startedAt) return
    const seconds = Math.round(elapsed())
    const s = addSession({ bookId: t.bookId, startedAt: t.startedAt, endedAt: new Date().toISOString(), seconds, toPage: parseInt(toPage, 10) || 0, manual: false })
    const bookId = t.bookId
    timer.clear()
    setEnding(false)
    if (seconds < REWARD.minSessionSeconds) toast(`${fmtDuration(seconds)} 읽었어요. 기록해 뒀어요.`)
    else if (!useStore.getState().db.rewards[`earn:session:${s.id}`]) toast('오늘의 세션 스탬프는 모두 받았어요. 기록은 잘 남겼어요.')
    nav(goNote ? `/books/${bookId}` : `/books/${bookId}?tab=sessions`)
  }
  const saveManual = () => {
    const now = new Date()
    const seconds = Math.max(0, parseInt(minutes, 10) || 0) * 60
    addSession({ bookId: pickId, startedAt: new Date(+now - seconds * 1000).toISOString(), endedAt: now.toISOString(), seconds, toPage: parseInt(toPage, 10) || 0, manual: true })
    setManual(false)
    toast('독서 기록을 남겼어요')
    nav(`/books/${pickId}`)
  }

  // ── 진행 중인 세션 ──
  if (activeBook && !activeBook.deleted) {
    const sec = elapsed()
    const companion = CHARACTER_MAP[t.characterId ?? ''] ?? CHARACTER_MAP[REWARD.starterCharacter]
    return (
      <div className="session">
        <div className="eyebrow">Reading session</div>
        <h1 className="page-title" style={{ margin: '4px 0 2px' }}>{activeBook.title}</h1>
        <p className="muted">{activeBook.author}</p>
        <div className={'session-stage' + (running ? ' running' : '')} style={{ marginTop: 26 }}>
          <CharImg id={companion.image} className="reader" alt={`${companion.name}이(가) 함께 읽는 중`} />
          <OpenBook />
        </div>
        <div className="session-floor" />
        <p className="hand" style={{ marginTop: 12, fontSize: 19 }}>{running ? `${companion.name}: “${companion.lines.read}”` : `${companion.name}: “${companion.lines.rest}”`}</p>
        <div className="clock" aria-live="off">{fmtClock(sec)}</div>
        <p className="small muted">{running ? '읽는 중' : '잠시 멈춤'} · 목표 시간은 없어요. 읽고 싶은 만큼만.</p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 20 }}>
          {running
            ? <button className="btn lg" onClick={timer.pause}><Icon name="pause" />일시 정지</button>
            : <button className="btn lg primary" onClick={timer.resume}><Icon name="play" />이어 읽기</button>}
          <button className="btn lg mint" onClick={openEnd}><Icon name="stop" />독서 종료</button>
        </div>

        {ending && (
          <Modal
            title="오늘은 여기까지" onClose={() => setEnding(false)}
            footer={
              <>
                <button className="btn ghost danger" onClick={() => { timer.clear(); setEnding(false); toast('세션을 기록하지 않았어요') }}>기록하지 않기</button>
                <button className="btn" onClick={() => finish(false)}>저장</button>
                <button className="btn primary" onClick={() => finish(true)}><Icon name="pencil" />저장하고 노트 쓰기</button>
              </>
            }
          >
            <div className="stack">
              <p><b className="mono" style={{ fontSize: 20 }}>{fmtDuration(Math.round(sec))}</b> 동안 읽었어요.</p>
              <label className="field"><span>어디까지 읽었나요? (선택)</span>
                <div className="row"><input className="input" style={{ width: 120 }} type="number" min={0} value={toPage} onChange={(e) => setToPage(e.target.value)} autoFocus /><span className="mono muted">/ {activeBook.totalPages || '—'} 쪽</span></div>
              </label>
            </div>
          </Modal>
        )}
      </div>
    )
  }

  // ── 시작 전 ──
  const picked = booksRec[pickId] && !booksRec[pickId].deleted ? booksRec[pickId] : undefined
  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="page-head">
        <div className="grow">
          <h1 className="page-title">독서 세션</h1>
          <p className="page-sub">친구와 함께 조용히 읽는 시간</p>
        </div>
      </div>
      {!books.length ? (
        <div className="sheet"><Empty character="coffee" title="먼저 읽을 책을 책장에 들여놓아요"><Link className="btn primary" to="/books?add=1"><Icon name="plus" />책 등록</Link></Empty></div>
      ) : (
        <div className="sheet pad stack">
          <div className="eyebrow">읽을 책 고르기</div>
          <div className="pick-list">
            {books.map((b) => (
              <button key={b.id} className={'pick' + (pickId === b.id ? ' on' : '')} onClick={() => setPickId(b.id)} aria-pressed={pickId === b.id}>
                <div style={{ fontSize: 10 }}><Cover book={b} /></div>
                <b className="ellipsis">{b.title}</b>
                <span className="muted">{fmtDuration(sessionSeconds(b.id, sessionsRec))}</span>
              </button>
            ))}
          </div>
          <hr className="dash" style={{ margin: 0 }} />
          <div className="row wrap">
            <button className="btn primary lg" disabled={!picked} onClick={start}><Icon name="play" />독서 시작</button>
            <button className="btn" disabled={!picked} onClick={() => { setMinutes(''); setToPage(picked?.currentPage ? String(picked.currentPage) : ''); setManual(true) }}><Icon name="pencil" />시간 재지 않고 기록</button>
            <span className="small muted grow">타이머는 시간을 재기만 해요. 채워야 할 목표는 없어요.</span>
          </div>
        </div>
      )}

      {manual && picked && (
        <Modal
          title="시간 재지 않고 기록" onClose={() => setManual(false)}
          footer={<><button className="btn ghost" onClick={() => setManual(false)}>취소</button><button className="btn primary" onClick={saveManual}>기록 남기기</button></>}
        >
          <div className="stack">
            <p><b>{picked.title}</b></p>
            <div className="form-grid">
              <label className="field"><span>읽은 시간 (분, 선택)</span><input className="input" type="number" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="비워 둬도 돼요" /></label>
              <label className="field"><span>어디까지 읽었나요? (쪽, 선택)</span><input className="input" type="number" min={0} value={toPage} onChange={(e) => setToPage(e.target.value)} /></label>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
