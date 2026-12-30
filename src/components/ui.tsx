import { useEffect, type ReactNode } from 'react'
import { characterImage } from '../data/characters'
import { useAssetUrl } from '../lib/assets'
import { useToasts } from '../lib/store'
import { hash } from '../lib/util'
import type { Book, BookStatus } from '../types'

// ── 아이콘: 손으로 그린 듯한 둥근 선 ─────────────────────────
const ICONS: Record<string, string> = {
  store: 'M4 10v9h16v-9M3 10l2-5h14l2 5zM9 19v-5h6v5',
  shelf: 'M4 4v16M20 4v16M4 12h16M4 20h16M7 12V7M10 12V6M13 12V8M8 20v-5M12 20v-4M16 20v-5',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  face: 'M12 4c5 0 8 3 8 8s-3 8-8 8-8-3-8-8 3-8 8-8zM9 11v.6M15 11v.6M10 15h4',
  receipt: 'M6 3v18l2-1.5L10 21l2-1.5 2 1.5 2-1.5 2 1.5V3zM9 8h6M9 12h6',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M4 6h16M4 12h16M4 18h16',
  up: 'M6 14l6-6 6 6',
  down: 'M6 10l6 6 6-6',
  back: 'M14 6l-6 6 6 6',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  stop: 'M6 6h12v12H6z',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2',
  stamp: 'M9 4h6v5l2 4H7l2-4zM5 16h14v4H5z',
  image: 'M4 5h16v14H4zM4 16l4-4 4 4 3-3 5 5M15 9.4v.2',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  quote: 'M6 8h4v4c0 2-1 3-3 4M14 8h4v4c0 2-1 3-3 4',
  table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  bulb: 'M9 17h6M10 20h4M12 4a5 5 0 00-3 9v2h6v-2a5 5 0 00-3-9z',
  question: 'M9 9a3 3 0 115 2c-1 1-2 1.5-2 3M12 18v.3',
  text: 'M5 6h14M12 6v13',
  heading: 'M6 5v14M18 5v14M6 12h12',
  cloud: 'M7 18a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0117 18z',
  bookmark: 'M7 4h10v16l-5-4-5 4z',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13',
  edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  ul: 'M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1',
  ol: 'M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M4 15.5c1-1.5 3-.5 2 1L4 19h2.5',
  cloudSync: 'M7 18a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0117 18zM10 14l2-2 2 2M12 12v5',
}
export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.plus} />
    </svg>
  )
}

export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn ghost icon" onClick={onClose} aria-label="닫기"><Icon name="close" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Toasts() {
  const list = useToasts((s) => s.list)
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>)}
    </div>
  )
}

const STAR = 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z'
export function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <span className={'stars' + (onChange ? '' : ' ro')} aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" className={n <= value ? 'on' : ''} onClick={() => onChange(n === value ? 0 : n)} aria-label={`${n}점`}>
            <svg viewBox="0 0 24 24"><path d={STAR} /></svg>
          </button>
        ) : (
          <span key={n} className={n <= value ? 'on' : ''}><svg viewBox="0 0 24 24"><path d={STAR} /></svg></span>
        ),
      )}
    </span>
  )
}

export const STATUS: Record<BookStatus, string> = { want: '읽고 싶은 책', reading: '읽는 중', done: '완독', paused: '잠시 멈춤' }
export const STATUS_ORDER: BookStatus[] = ['reading', 'want', 'done', 'paused']
export const StatusTag = ({ status }: { status: BookStatus }) => <span className={`tag ${status}`}>{STATUS[status]}</span>

const COVER_COLORS = ['#BFD9D1', '#EAC3CA', '#F5DD99', '#B9D1E5', '#E9AA84', '#D9CDE6', '#C9DD9A']
/** 표지 이미지가 없으면 제목으로 만든 종이 표지를 보여 준다. */
export function Cover({ book }: { book: Pick<Book, 'title' | 'author' | 'coverAssetId' | 'coverUrl'> }) {
  const assetUrl = useAssetUrl(book.coverAssetId)
  const src = assetUrl || (!book.coverAssetId ? book.coverUrl : '')
  return (
    <div className="cover" style={{ background: COVER_COLORS[hash(book.title || '-') % COVER_COLORS.length] }}>
      {src ? (
        <img src={src} alt={`${book.title} 표지`} loading="lazy" />
      ) : (
        <div className="cover-gen">
          <b>{book.title || '제목 없음'}</b>
          <i />
          <span>{book.author}</span>
        </div>
      )}
    </div>
  )
}

export const progressOf = (b: Pick<Book, 'currentPage' | 'totalPages' | 'status'>) =>
  b.totalPages > 0 ? Math.round(Math.min(1, b.currentPage / b.totalPages) * 100) : b.status === 'done' ? 100 : 0

export function Progress({ value }: { value: number }) {
  return <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value}%` }} /></div>
}

export function CharImg({ id, className, alt = '' }: { id: string; className?: string; alt?: string }) {
  return <img className={className} src={characterImage(id)} alt={alt} draggable={false} />
}

export function Empty({ character = 'onigiri', title, children }: { character?: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <CharImg id={character} />
      <p className="hand">{title}</p>
      {children && <div className="row wrap" style={{ justifyContent: 'center', marginTop: 12 }}>{children}</div>}
    </div>
  )
}
