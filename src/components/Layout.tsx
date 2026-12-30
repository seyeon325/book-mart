import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/sync'
import { elapsed, useTimer } from '../lib/timer'
import { fmtClock } from '../lib/util'
import { CharImg, Icon, Toasts } from './ui'

const MENU = [
  { to: '/', label: '나의 편의점', short: '편의점', icon: 'store' },
  { to: '/books', label: '나의 책장', short: '책장', icon: 'shelf' },
  { to: '/notes', label: '독서 기록', short: '기록', icon: 'pencil' },
  { to: '/collection', label: '캐릭터 도감', short: '도감', icon: 'face' },
  { to: '/report', label: '독서 결산', short: '결산', icon: 'receipt' },
]

function SaveState() {
  const save = useStore((s) => s.saveState)
  const pending = useStore((s) => Object.keys(s.dirty).length)
  const { sync, user } = useAuth()
  let cls = save === 'error' ? 'error' : save === 'saving' ? 'saving' : ''
  let text = save === 'error' ? '저장 실패' : save === 'saving' ? '저장 중' : '저장됨'
  if (save === 'saved') {
    if (sync === 'local') text = '저장됨 · 로컬'
    else if (!user) text = '저장됨 · 로그인 전'
    else if (sync === 'syncing') { text = '동기화 중'; cls = 'saving' }
    else if (sync === 'offline') { text = `오프라인 · 대기 ${pending}`; cls = 'saving' }
    else if (sync === 'error') { text = '동기화 오류'; cls = 'error' }
    else text = pending ? '동기화 대기' : '동기화됨'
  }
  return <Link to="/settings" className={`save-state ${cls}`} style={{ textDecoration: 'none' }} title="데이터 · 동기화 설정"><i />{text}</Link>
}

/** 독서 세션이 진행 중이면 어느 화면에서든 시계를 보여 주고, 누르면 세션으로 돌아간다. */
function SessionPill() {
  const t = useTimer()
  const title = useStore((s) => (t.bookId ? s.db.books[t.bookId]?.title : ''))
  const { pathname } = useLocation()
  const [, tick] = useState(0)
  useEffect(() => {
    if (!t.resumedAt) return
    const i = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(i)
  }, [t.resumedAt])
  if (!t.bookId || pathname === '/session') return null
  return (
    <Link to="/session" className={'sess-pill' + (t.resumedAt ? ' on' : '')} title={`${title} · 독서 세션으로 돌아가기`}>
      <i />{fmtClock(elapsed(t))}<span>{t.resumedAt ? '읽는 중' : '멈춤'}</span>
    </Link>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="logo" aria-label="BOOK MART 홈">
            <CharImg id="onigiri" />
            <span><b>BOOK MART</b><small><em>24H</em>나만의 독서 편의점</small></span>
          </Link>
          <nav className="nav" aria-label="주 메뉴">
            {MENU.map((m, i) => (
              <NavLink key={m.to} to={m.to} end={m.to === '/'}><i>{String(i + 1).padStart(2, '0')}</i>{m.label}</NavLink>
            ))}
          </nav>
          <span className="grow" />
          <SessionPill />
          <SaveState />
          <NavLink to="/settings" className="btn ghost icon" aria-label="설정"><Icon name="gear" /></NavLink>
        </div>
      </header>
      <main className="main"><Outlet /></main>
      <nav className="tabbar" aria-label="주 메뉴">
        {MENU.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.to === '/'}><Icon name={m.icon} />{m.short}</NavLink>
        ))}
      </nav>
      <Toasts />
    </div>
  )
}
