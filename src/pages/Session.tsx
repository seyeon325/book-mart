import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import NoteEditor from '../components/NoteEditor'
import { Cover, Empty, Icon, Modal } from '../components/ui'
import { REWARD } from '../config/rewards'
import { CHARACTER_MAP, characterImage } from '../data/characters'
import { addSession, sessionSeconds } from '../lib/actions'
import { discoveredIds } from '../lib/rewards'
import { toast, useStore } from '../lib/store'
import { elapsed, timer, useTimer } from '../lib/timer'
import { alive, fmtClock, fmtDuration } from '../lib/util'

/** 편의점 창가 자리: 캐릭터가 컵라면을 옆에 두고 함께 책을 읽는다. */
function WindowSeat({ image, running, night }: { image: string; running: boolean; night: boolean }) {
  const K = '#292924'
  return (
    <svg className={'seat' + (running ? ' running' : '')} viewBox="0 0 320 210" role="img" aria-label="편의점 창가 자리에서 함께 읽는 친구">
      <g stroke={K} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none">
        <rect x="0" y="0" width="320" height="210" fill={night ? '#5F7098' : '#B9D1E5'} stroke="none" />
        {night
          ? <><path d="M262 28q-16 3-16 18t16 18q-7-6-7-18t7-18z" fill="#F5DD99" /><path d="M40 34v8M36 38h8M96 20v6M93 23h6M196 44v6M193 47h6" stroke="#FFFDF6" strokeWidth="1.8" /></>
          : <><circle cx="258" cy="44" r="16" fill="#F5DD99" /><path d="M34 58q3-12 15-9q8-11 20-2q12 0 11 11z" fill="#FFFDF6" /></>}
        <path d="M0 132q50-22 104-6q52-20 110-2q52-16 106 4v30H0z" fill={night ? '#4C5C84' : '#BFD9D1'} stroke="none" />
        <path d="M106 0v150M214 0v150" />
        <rect x="14" y="14" width="58" height="24" rx="4" fill="#F5DD99" />
        <text x="43" y="31" textAnchor="middle" fontSize="13" letterSpacing="1" fill={K} stroke="none" style={{ fontFamily: 'var(--f-display)' }}>24H</text>
      </g>
      <image className="seat-char" href={image} x="96" y="46" width="128" height="117" />
      <g stroke={K} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none">
        <rect x="-4" y="150" width="328" height="16" fill="#E8CFA3" />
        <rect x="-4" y="166" width="328" height="48" fill="#FBF7E9" />
        <path d="M0 188h320" strokeWidth="1.5" strokeDasharray="2 7" />
        {/* 펼친 책 */}
        <path d="M118 132q21-9 42 0q21-9 42 0v22q-21-9-42 0q-21-9-42 0z" fill="#FFFDF6" /><path d="M160 132v22" />
        <path d="M126 140q13-4 26 0M168 140q13-4 26 0" strokeWidth="1.6" />
        {/* 컵라면 */}
        <path d="M244 122h36l-5 30h-26z" fill="#FFFDF6" /><path d="M246 131h32" stroke="#D9694F" strokeWidth="5" /><path d="M241 122h42" strokeWidth="3" />
        <path d="M268 120l14-22M274 120l12-20" strokeWidth="1.8" />
        <g className="seat-steam" strokeWidth="2"><path d="M252 112q-5-6 0-12t0-12" /><path d="M262 110q-5-6 0-12" /></g>
        {/* 바나나우유 */}
        <path d="M42 126h22v6q7 3 7 11q0 5-3 9H38q-3-4-3-9q0-8 7-11z" fill="#FBE7A0" /><rect x="41" y="121" width="24" height="6" rx="2" fill="#A9CF8A" />
      </g>
    </svg>
  )
}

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
    const hour = new Date().getHours()
    const night = hour >= 19 || hour < 6
    return (
      <div className="sess">
        <aside className="sess-side">
          <div className="sess-card">
            <div className="sess-stage-wrap"><WindowSeat image={characterImage(companion.image)} running={running} night={night} /></div>
            <div className="sess-info">
              <img className="sess-mini" src={characterImage(companion.image)} alt="" />
              <div className="led" aria-live="off">
                <small>{running ? 'READING' : 'PAUSED'}</small>
                {fmtClock(sec)}
              </div>
              <div className="sess-btns">
                {running
                  ? <button className="btn" onClick={timer.pause}><Icon name="pause" />일시 정지</button>
                  : <button className="btn primary" onClick={timer.resume}><Icon name="play" />이어 읽기</button>}
                <button className="btn mint" onClick={openEnd}><Icon name="stop" />독서 종료</button>
              </div>
            </div>
          </div>
          <p className="hand sess-line">{companion.name}: “{running ? companion.lines.read : companion.lines.rest}”</p>
          <p className="small muted sess-note">목표 시간은 없어요. 읽고 싶은 만큼만.</p>
        </aside>

        <section className="sess-main">
          <div className="eyebrow">Reading session</div>
          <h1 className="book-title" style={{ margin: '2px 0' }}>{activeBook.title}</h1>
          <p className="muted small">{activeBook.author}{activeBook.currentPage ? ` · p.${activeBook.currentPage}부터` : ''}</p>
          <div className="sheet sess-notes">
            <div className="rail"><b>읽는 중 기록</b><span>NOTES</span><span className="code">시계는 계속 가요</span><i className="bars" /></div>
            <NoteEditor bookId={activeBook.id} only="during" compact />
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>여기 적은 내용은 이 책 독서노트의 ‘읽는 중’에 그대로 저장돼요. <Link to={`/books/${activeBook.id}`}>노트 전체 보기</Link></p>
        </section>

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
