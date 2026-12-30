import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/sync'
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

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="logo" aria-label="BOOK MART 홈">
            <CharImg id="onigiri" />
            <span><b>BOOK MART</b><small>나만의 독서 편의점</small></span>
          </Link>
          <nav className="nav" aria-label="주 메뉴">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.to === '/'}><Icon name={m.icon} />{m.label}</NavLink>
            ))}
          </nav>
          <span className="grow" />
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
