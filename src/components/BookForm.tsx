import { useState } from 'react'
import { allTemplates, blankBook, saveBook } from '../lib/actions'
import { saveAsset } from '../lib/assets'
import { searchBooks, type BookHit } from '../lib/bookSearch'
import { toast } from '../lib/store'
import type { Book, BookStatus } from '../types'
import { Cover, Icon, Modal, Stars, STATUS, STATUS_ORDER } from './ui'

type Draft = Omit<Book, 'updatedAt'>

/** 책 추가·수정 창. 검색이 실패해도 아래 입력란으로 언제든 직접 등록할 수 있다. */
export default function BookForm({ book, onClose, onSaved }: { book?: Book; onClose: () => void; onSaved?: (id: string) => void }) {
  const isNew = !book
  const [d, setD] = useState<Draft>(() => (book ? { ...book } : blankBook()))
  const [tags, setTags] = useState(() => (book?.tags ?? []).join(', '))
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<BookHit[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchMsg, setSearchMsg] = useState('')
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const num = (v: string) => Math.max(0, parseInt(v, 10) || 0)

  const search = async () => {
    if (!q.trim()) return
    setSearching(true); setSearchMsg(''); setHits(null)
    try {
      const r = await searchBooks(q)
      setHits(r)
      if (!r.length) setSearchMsg('검색 결과가 없어요. 아래에 직접 입력해 주세요.')
    } catch {
      setSearchMsg('지금은 책 검색에 연결할 수 없어요. 아래에 직접 입력해 주세요.')
    } finally {
      setSearching(false)
    }
  }
  const pick = (h: BookHit) => {
    setD((x) => ({ ...x, title: h.title, author: h.author, publisher: h.publisher, publishedDate: h.publishedDate, isbn: h.isbn, totalPages: h.totalPages, genre: h.genre || x.genre, coverUrl: h.coverUrl, coverAssetId: undefined }))
    setHits(null)
  }
  const upload = async (f?: File) => {
    if (!f) return
    try { set('coverAssetId', await saveAsset(f)) } catch { toast('이미지를 저장하지 못했어요', 'error') }
  }
  const submit = () => {
    if (!d.title.trim()) { toast('책 제목을 적어 주세요', 'error'); return }
    saveBook({ ...d, title: d.title.trim(), tags: tags.split(',').map((t) => t.trim()).filter(Boolean) }, isNew)
    toast(isNew ? '책장에 책을 꽂았어요' : '책 정보를 고쳤어요')
    onClose()
    onSaved?.(d.id)
  }

  return (
    <Modal
      wide title={isNew ? '책 등록' : '책 정보 수정'} onClose={onClose}
      footer={<><button className="btn ghost" onClick={onClose}>취소</button><button className="btn primary" onClick={submit}><Icon name="check" />{isNew ? '책장에 꽂기' : '저장'}</button></>}
    >
      <div className="stack">
        <div>
          <div className="row">
            <div className="search grow" style={{ maxWidth: 'none' }}>
              <Icon name="search" />
              <input className="input" placeholder="책 제목 또는 ISBN으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
            </div>
            <button className="btn" onClick={search} disabled={searching}>{searching ? '찾는 중…' : '검색'}</button>
          </div>
          {searchMsg && <p className="small muted" style={{ marginTop: 6 }}>{searchMsg}</p>}
          {hits && hits.length > 0 && (
            <div style={{ maxHeight: 260, overflow: 'auto', marginTop: 8 }}>
              {hits.map((h, i) => (
                <div className="hit" key={i}>
                  <Cover book={{ title: h.title, author: '', coverUrl: h.coverUrl }} />
                  <div style={{ minWidth: 0 }}>
                    <b className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>{h.title}</b>
                    <span className="small muted ellipsis" style={{ display: 'block' }}>{[h.author, h.publisher, h.publishedDate].filter(Boolean).join(' · ')}</span>
                  </div>
                  <button className="btn sm" onClick={() => pick(h)}>선택</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <hr className="dash" style={{ margin: 0 }} />
        <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div style={{ width: 96, flex: 'none', fontSize: 11 }} className="stack">
            <Cover book={d} />
            <label className="btn sm" style={{ cursor: 'pointer' }}>
              <Icon name="upload" />표지
              <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {(d.coverAssetId || d.coverUrl) && <button className="btn sm ghost" onClick={() => setD((x) => ({ ...x, coverAssetId: undefined, coverUrl: '' }))}>표지 지우기</button>}
          </div>
          <div className="form-grid grow">
            <label className="field full"><span>책 제목 *</span><input className="input" value={d.title} onChange={(e) => set('title', e.target.value)} autoFocus={!isNew} /></label>
            <label className="field"><span>저자</span><input className="input" value={d.author} onChange={(e) => set('author', e.target.value)} /></label>
            <label className="field"><span>출판사</span><input className="input" value={d.publisher} onChange={(e) => set('publisher', e.target.value)} /></label>
            <label className="field"><span>출판일</span><input className="input" value={d.publishedDate} onChange={(e) => set('publishedDate', e.target.value)} placeholder="2024-05-01" /></label>
            <label className="field"><span>ISBN</span><input className="input" value={d.isbn} onChange={(e) => set('isbn', e.target.value)} /></label>
            <label className="field"><span>장르</span><input className="input" value={d.genre} onChange={(e) => set('genre', e.target.value)} placeholder="소설, 디자인, 인문…" /></label>
            <label className="field"><span>개인 태그 (쉼표로 구분)</span><input className="input" value={tags} onChange={(e) => setTags(e.target.value)} /></label>
            <label className="field"><span>전체 페이지</span><input className="input" type="number" min={0} value={d.totalPages || ''} onChange={(e) => set('totalPages', num(e.target.value))} /></label>
            <label className="field"><span>현재 읽은 페이지</span><input className="input" type="number" min={0} value={d.currentPage || ''} onChange={(e) => set('currentPage', num(e.target.value))} /></label>
            <label className="field"><span>독서 상태</span>
              <select className="input" value={d.status} onChange={(e) => set('status', e.target.value as BookStatus)}>
                {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
              </select>
            </label>
            <div className="field"><span>별점</span><div style={{ paddingTop: 6 }}><Stars value={d.rating} onChange={(n) => set('rating', n)} /></div></div>
            <label className="field"><span>독서 시작일</span><input className="input" type="date" value={d.startedAt} onChange={(e) => set('startedAt', e.target.value)} /></label>
            <label className="field"><span>완료일</span><input className="input" type="date" value={d.finishedAt} onChange={(e) => set('finishedAt', e.target.value)} /></label>
          </div>
        </div>
        {isNew && (
          <div>
            <div className="field" style={{ marginBottom: 6 }}><span>기록 템플릿 — 나중에 항목을 자유롭게 고칠 수 있어요</span></div>
            <div className="tpl-grid">
              {allTemplates().map((t) => (
                <button key={t.id} type="button" className={'tpl' + (d.templateId === t.id ? ' on' : '')} onClick={() => set('templateId', t.id)}>
                  <b>{t.name}</b><span>{t.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
