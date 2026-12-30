import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import Placeholder from '@tiptap/extension-placeholder'
import TextStyle from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { memo, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { create } from 'zustand'
import { CHARACTERS, DECO_STICKERS, stickerUrl } from '../data/characters'
import { BLOCK_NAME, BLOCK_TYPES, PHASES } from '../data/templates'
import { addBlock, allTemplates, appendTemplate, blocksOf, deleteBlock, moveBlock, saveNoteAsTemplate, updateBlock } from '../lib/actions'
import { saveAsset, useAssetUrl } from '../lib/assets'
import { discoveredIds } from '../lib/rewards'
import { toast, useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { BlockType, Phase, ReadingBlock } from '../types'
import { Icon, Modal } from './ui'

/**
 * 블록 기반 독서노트 에디터.
 * 블록 하나가 ReadingBlocks 의 한 행이고, 글이 들어가는 블록은 Tiptap 편집기를 하나씩 가진다.
 * 입력은 곧바로 저장소에 기록되어 자동 저장된다.
 */
const useActive = create<{ editor: Editor | null; focusId: string | null }>(() => ({ editor: null, focusId: null }))
/** 새 블록을 만들고 곧바로 그 블록에 커서를 둔다. */
const addAndFocus = (bookId: string, phase: Phase, type: BlockType, afterId?: string) =>
  useActive.setState({ focusId: addBlock(bookId, phase, type, afterId) })

const TEXT_COLORS = ['#C8553D', '#3F6FA3', '#4E8B72', '#8A6A3B']
const HIGHLIGHTS = ['#F5DD99', '#EAC3CA', '#BFD9D1', '#B9D1E5']

function RichText({ html, placeholder, onChange }: { html: string; placeholder: string; onChange: (html: string) => void }) {
  const cb = useRef(onChange)
  cb.current = onChange
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: false, codeBlock: false, blockquote: false, horizontalRule: false, code: false }),
      Underline, TextStyle, Color, Highlight.configure({ multicolor: true }),
      Placeholder.configure({ placeholder }),
    ],
    content: html || '',
    onUpdate: ({ editor }) => cb.current(editor.isEmpty ? '' : editor.getHTML()),
    onFocus: ({ editor }) => useActive.setState({ editor }),
  })
  // 다른 기기에서 동기화된 내용은 편집 중이 아닐 때만 반영한다.
  useEffect(() => {
    if (!editor || editor.isFocused) return
    const cur = editor.isEmpty ? '' : editor.getHTML()
    if (cur !== (html || '')) editor.commands.setContent(html || '', false)
  }, [html, editor])
  useEffect(() => () => { if (useActive.getState().editor === editor) useActive.setState({ editor: null }) }, [editor])
  return <EditorContent editor={editor} className="rt" />
}

function Toolbar() {
  const editor = useActive((s) => s.editor)
  const [, force] = useReducer((x: number) => x + 1, 0)
  useEffect(() => {
    if (!editor) return
    editor.on('transaction', force)
    return () => { editor.off('transaction', force) }
  }, [editor])
  const ok = !!editor && !editor.isDestroyed
  const is = (name: string, attrs?: Record<string, unknown>) => (ok && editor!.isActive(name, attrs) ? ' on' : '')
  const hold = (e: React.MouseEvent) => e.preventDefault() // 편집기의 선택 영역을 잃지 않게
  const chain = () => editor!.chain().focus()
  return (
    <div className="toolbar" role="toolbar" aria-label="글자 서식" onMouseDown={hold}>
      <button className={'tb' + is('bold')} disabled={!ok} onClick={() => chain().toggleBold().run()} aria-label="굵게" title="굵게"><b>B</b></button>
      <button className={'tb' + is('italic')} disabled={!ok} onClick={() => chain().toggleItalic().run()} aria-label="기울임" title="기울임"><i style={{ fontFamily: 'Georgia, serif' }}>I</i></button>
      <button className={'tb' + is('underline')} disabled={!ok} onClick={() => chain().toggleUnderline().run()} aria-label="밑줄" title="밑줄"><u>U</u></button>
      <span className="tb-sep" />
      <button className={'tb' + is('bulletList')} disabled={!ok} onClick={() => chain().toggleBulletList().run()} aria-label="글머리 목록" title="글머리 목록"><Icon name="ul" /></button>
      <button className={'tb' + is('orderedList')} disabled={!ok} onClick={() => chain().toggleOrderedList().run()} aria-label="번호 목록" title="번호 목록"><Icon name="ol" /></button>
      <span className="tb-sep" />
      <span className="small muted" style={{ marginRight: 2 }}>글자</span>
      <button className="sw" style={{ background: 'var(--ink)' }} disabled={!ok} onClick={() => chain().unsetColor().run()} aria-label="기본 글자색" title="기본 글자색" />
      {TEXT_COLORS.map((c) => (
        <button key={c} className="sw" style={{ background: c, boxShadow: is('textStyle', { color: c }) ? '0 0 0 2px var(--yellow)' : undefined }} disabled={!ok} onClick={() => chain().setColor(c).run()} aria-label={`글자색 ${c}`} />
      ))}
      <span className="tb-sep" />
      <span className="small muted" style={{ marginRight: 2 }}>형광펜</span>
      {HIGHLIGHTS.map((c) => (
        <button key={c} className="sw hl" style={{ background: c, boxShadow: is('highlight', { color: c }) ? '0 0 0 2px var(--ink)' : undefined }} disabled={!ok} onClick={() => chain().toggleHighlight({ color: c }).run()} aria-label={`형광펜 ${c}`} />
      ))}
      <button className="sw hl none" disabled={!ok} onClick={() => chain().unsetHighlight().run()} aria-label="형광펜 지우기" title="형광펜 지우기" />
      {!ok && <span className="small muted" style={{ marginLeft: 'auto' }}>글을 선택하면 서식을 바꿀 수 있어요</span>}
    </div>
  )
}

const RICH: BlockType[] = ['heading', 'paragraph', 'quote', 'thought', 'insight', 'question']
const PLACEHOLDER: Partial<Record<BlockType, string>> = {
  heading: '제목', paragraph: '적어 보세요', quote: '문장을 옮겨 적어 보세요', thought: '떠오른 생각', insight: '작업에 가져가고 싶은 것', question: '묻고 싶은 것',
}

function ImageBlock({ b }: { b: ReadingBlock }) {
  const url = useAssetUrl(b.assetId || undefined)
  const pick = async (f?: File) => {
    if (!f) return
    try { updateBlock(b.id, { assetId: await saveAsset(f) }) } catch { toast('이미지를 저장하지 못했어요', 'error') }
  }
  if (!b.assetId)
    return (
      <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]) }}>
        <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        이미지를 끌어다 놓거나 눌러서 고르세요
      </label>
    )
  return (
    <div className="img-block">
      {url ? <img src={url} alt={b.label || '첨부 이미지'} /> : <div className="drop">이미지를 불러오는 중…</div>}
      <button className="btn sm ghost" style={{ marginTop: 4 }} onClick={() => updateBlock(b.id, { assetId: '' })}>이미지 바꾸기</button>
    </div>
  )
}

function StickerBlock({ b }: { b: ReadingBlock }) {
  const collections = useStore((s) => s.db.collections)
  const options = useMemo(() => {
    const found = discoveredIds(collections)
    return [...DECO_STICKERS.map((s) => s.id), ...CHARACTERS.filter((c) => found.has(c.id)).map((c) => 'char:' + c.id)]
  }, [collections])
  return (
    <div className="sticker-block">
      <img src={stickerUrl(b.sticker)} alt="스티커" />
      <div className="sticker-pick">
        {options.map((id) => (
          <button key={id} className={b.sticker === id ? 'on' : ''} onClick={() => updateBlock(b.id, { sticker: id })} aria-label="스티커 고르기"><img src={stickerUrl(id)} alt="" /></button>
        ))}
      </div>
    </div>
  )
}

function Checklist({ b }: { b: ReadingBlock }) {
  const setItems = (items: ReadingBlock['items']) => updateBlock(b.id, { items })
  const refs = useRef<Record<string, HTMLInputElement | null>>({})
  const add = (after: number) => {
    const item = { id: uid(), text: '', done: false }
    const items = [...b.items]
    items.splice(after + 1, 0, item)
    setItems(items)
    setTimeout(() => refs.current[item.id]?.focus(), 0)
  }
  return (
    <div>
      {b.items.map((it, i) => (
        <div key={it.id} className={'check-item' + (it.done ? ' done' : '')}>
          <input type="checkbox" checked={it.done} onChange={(e) => setItems(b.items.map((x) => (x.id === it.id ? { ...x, done: e.target.checked } : x)))} aria-label="완료" />
          <input
            ref={(el) => { refs.current[it.id] = el }} className="plain-input" value={it.text} placeholder="할 일"
            onChange={(e) => setItems(b.items.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add(i) }
              if (e.key === 'Backspace' && !it.text && b.items.length > 1) {
                e.preventDefault()
                setItems(b.items.filter((x) => x.id !== it.id))
                const prev = b.items[i - 1] ?? b.items[i + 1]
                setTimeout(() => refs.current[prev.id]?.focus(), 0)
              }
            }}
          />
        </div>
      ))}
      <button className="btn sm ghost" style={{ marginTop: 2 }} onClick={() => add(b.items.length - 1)}><Icon name="plus" />항목</button>
    </div>
  )
}

function TableBlock({ b }: { b: ReadingBlock }) {
  const rows = b.rows.length ? b.rows : [['', ''], ['', '']]
  const set = (rows: string[][]) => updateBlock(b.id, { rows })
  const cols = rows[0].length
  return (
    <div>
      <table className="tbl">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}><input value={c} aria-label={`${i + 1}행 ${j + 1}열`} onChange={(e) => set(rows.map((rr, ii) => (ii === i ? rr.map((cc, jj) => (jj === j ? e.target.value : cc)) : rr)))} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row wrap" style={{ marginTop: 6, gap: 6 }}>
        <button className="btn sm ghost" onClick={() => set([...rows, Array(cols).fill('')])}><Icon name="plus" />행</button>
        <button className="btn sm ghost" disabled={cols >= 6} onClick={() => set(rows.map((r) => [...r, '']))}><Icon name="plus" />열</button>
        <button className="btn sm ghost" disabled={rows.length <= 1} onClick={() => set(rows.slice(0, -1))}><Icon name="minus" />행</button>
        <button className="btn sm ghost" disabled={cols <= 1} onClick={() => set(rows.map((r) => r.slice(0, -1)))}><Icon name="minus" />열</button>
      </div>
    </div>
  )
}

const safeUrl = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : '')

const Block = memo(function Block({ b, first, last }: { b: ReadingBlock; first: boolean; last: boolean }) {
  const labelled = b.type !== 'divider' && b.type !== 'heading' && b.type !== 'sticker' && b.type !== 'link' && b.type !== 'page'
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (useActive.getState().focusId !== b.id) return
    const t = setTimeout(() => {
      useActive.setState({ focusId: null })
      el.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      el.current?.querySelector<HTMLElement>('[contenteditable="true"], .page-chip input, .check-item .plain-input, .link-card input')?.focus({ preventScroll: true })
    }, 40)
    return () => clearTimeout(t)
  }, [b.id])
  return (
    <div className={`block t-${b.type}`} ref={el}>
      <div className="block-gutter">
        <button className="gbtn" onClick={() => moveBlock(b.id, -1)} disabled={first} aria-label="위로 옮기기" title="위로"><Icon name="up" /></button>
        <button className="gbtn" onClick={() => moveBlock(b.id, 1)} disabled={last} aria-label="아래로 옮기기" title="아래로"><Icon name="down" /></button>
        <button className="gbtn" onClick={() => deleteBlock(b.id)} aria-label={`${BLOCK_NAME[b.type]} 블록 삭제`} title="삭제"><Icon name="trash" /></button>
      </div>
      <div className="block-body">
        {(b.type === 'thought' || b.type === 'insight') && (
          <div className="block-kind"><Icon name={b.type === 'thought' ? 'cloud' : 'bulb'} />{BLOCK_NAME[b.type]}</div>
        )}
        {labelled && (
          <input className="plain-input block-label" value={b.label} placeholder="소제목 (선택)" onChange={(e) => updateBlock(b.id, { label: e.target.value })} aria-label="소제목" />
        )}
        {RICH.includes(b.type) && <RichText html={b.html} placeholder={b.hint || PLACEHOLDER[b.type] || ''} onChange={(html) => updateBlock(b.id, { html })} />}
        {(b.type === 'quote' || b.type === 'page') && (
          <label className="page-chip">p.<input value={b.page} inputMode="numeric" placeholder="쪽" onChange={(e) => updateBlock(b.id, { page: e.target.value })} aria-label="페이지 번호" /></label>
        )}
        {b.type === 'image' && <ImageBlock b={b} />}
        {b.type === 'checklist' && <Checklist b={b} />}
        {b.type === 'table' && <TableBlock b={b} />}
        {b.type === 'sticker' && <StickerBlock b={b} />}
        {b.type === 'divider' && <hr className="block-divider" />}
        {b.type === 'link' && (
          <div className="link-card">
            <input className="plain-input" style={{ fontWeight: 600 }} value={b.label} placeholder="링크 제목" onChange={(e) => updateBlock(b.id, { label: e.target.value })} />
            {safeUrl(b.url) ? <a className="btn sm" href={safeUrl(b.url)} target="_blank" rel="noreferrer noopener" style={{ gridRow: '1 / 3', gridColumn: 2 }}><Icon name="link" />열기</a> : <span />}
            <input className="plain-input url" value={b.url} placeholder="https://" onChange={(e) => updateBlock(b.id, { url: e.target.value })} aria-label="링크 주소" />
          </div>
        )}
      </div>
    </div>
  )
})

function AddMenu({ bookId, phase, afterId }: { bookId: string; phase: Phase; afterId?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  return (
    <div className="add-row" ref={ref}>
      <button className="add-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}><Icon name="plus" />블록 추가</button>
      {open && (
        <div className="add-menu" role="menu">
          {BLOCK_TYPES.map((t) => (
            <button key={t.type} role="menuitem" onClick={() => { addAndFocus(bookId, phase, t.type, afterId); setOpen(false) }}><Icon name={t.icon} />{t.name}</button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 독서 세션 중에 자주 쓰는 블록 */
const QUICK: { type: BlockType; name: string; icon: string }[] = [
  { type: 'quote', name: '문장', icon: 'quote' },
  { type: 'thought', name: '생각', icon: 'cloud' },
  { type: 'question', name: '질문', icon: 'question' },
  { type: 'paragraph', name: '메모', icon: 'text' },
  { type: 'page', name: '쪽수', icon: 'bookmark' },
  { type: 'image', name: '사진', icon: 'image' },
]

/**
 * only 를 주면 그 단계만 보여 준다. compact 는 독서 세션 옆에 두는 간결한 모양.
 */
export default function NoteEditor({ bookId, only, compact }: { bookId: string; only?: Phase; compact?: boolean }) {
  const blocksRec = useStore((s) => s.db.blocks)
  useStore((s) => s.db.templates) // 내 템플릿 목록 갱신용
  const blocks = useMemo(() => blocksOf(bookId, blocksRec), [bookId, blocksRec])
  const [tplOpen, setTplOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [name, setName] = useState('')

  return (
    <div className={'note' + (compact ? ' compact' : '')}>
      {compact && only && (
        <div className="quick-add" role="group" aria-label="기록 추가">
          {QUICK.map((q) => (
            <button key={q.type} className="btn sm" onClick={() => addAndFocus(bookId, only, q.type)}><Icon name={q.icon} />{q.name}</button>
          ))}
        </div>
      )}
      <div className="note-tools" hidden={compact}>
        <button className="btn sm" onClick={() => setTplOpen(true)}><Icon name="plus" />템플릿 항목 불러오기</button>
        <button className="btn sm" onClick={() => { setName(''); setSaveOpen(true) }} disabled={!blocks.length}><Icon name="bookmark" />지금 구성을 템플릿으로 저장</button>
        <span className="grow" />
        <span className="small muted">모든 항목은 선택이에요. 비워 둬도, 지워도 괜찮아요.</span>
      </div>
      <Toolbar />
      {PHASES.filter((p) => !only || p.id === only).map((p) => {
        const pi = PHASES.indexOf(p)
        const list = blocks.filter((b) => b.phase === p.id)
        return (
          <section key={p.id} className="phase">
            {!compact && (
              <div className={'phase-head checker ' + ['', 'yellow', 'pink'][pi]}>
                <h2>{p.name}</h2>
                <span className="eyebrow">{p.en}</span>
              </div>
            )}
            {compact && !list.length && <p className="small muted" style={{ padding: '10px 2px' }}>아직 적은 것이 없어요. 읽다가 멈추고 싶은 곳에서 위 버튼을 눌러 보세요.</p>}
            {list.map((b, i) => <Block key={b.id} b={b} first={i === 0} last={i === list.length - 1} />)}
            <AddMenu bookId={bookId} phase={p.id} afterId={list[list.length - 1]?.id} />
          </section>
        )
      })}

      {tplOpen && (
        <Modal title="템플릿 항목 불러오기" onClose={() => setTplOpen(false)}>
          <p className="small muted" style={{ marginBottom: 10 }}>고른 템플릿의 항목이 지금 노트 뒤에 덧붙어요. 이미 쓴 기록은 그대로예요.</p>
          <div className="tpl-grid">
            {allTemplates().map((t) => (
              <button key={t.id} className="tpl" onClick={() => { appendTemplate(bookId, t.id); setTplOpen(false) }}>
                <b>{t.name}</b><span>{t.description} · {t.seeds.length}개 항목</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {saveOpen && (
        <Modal
          title="나만의 템플릿으로 저장" onClose={() => setSaveOpen(false)}
          footer={<><button className="btn ghost" onClick={() => setSaveOpen(false)}>취소</button><button className="btn primary" disabled={!name.trim()} onClick={() => { saveNoteAsTemplate(bookId, name.trim()); setSaveOpen(false) }}>저장</button></>}
        >
          <p className="small muted" style={{ marginBottom: 10 }}>항목의 종류·소제목·순서만 저장해요. 적어 둔 내용은 담기지 않아요. 다음 책을 등록할 때 고를 수 있어요.</p>
          <label className="field"><span>템플릿 이름</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="예: 내 에세이 기록법" /></label>
        </Modal>
      )}
    </div>
  )
}
