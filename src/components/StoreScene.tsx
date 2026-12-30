import { useEffect, useRef, useState } from 'react'
import { CHARACTERS, characterImage } from '../data/characters'
import { SLOTS } from '../data/storeSlots'
import { useAssetUrl } from '../lib/assets'
import { clamp } from '../lib/util'
import type { Book, Character } from '../types'

/**
 * 편의점 내부를 정면에서 바라본 플랫 일러스트 (1200×700).
 * 가구·소품은 모두 이 파일의 SVG 로 그리고, 캐릭터는 독립 이미지 에셋을 자리(SLOTS)에 올린다.
 */
const INK = '#292924'
const WHITE = '#FFFDF6'
const C = { mint: '#BFD9D1', pink: '#EAC3CA', yellow: '#F5DD99', blue: '#B9D1E5', peach: '#E9AA84', wood: '#E8CFA3', cream: '#F6E9C8' }

type P = [kind: 'box' | 'can' | 'bottle' | 'bag' | 'book', w: number, h: number, color: string]

function Product({ x, base, p }: { x: number; base: number; p: P }) {
  const [k, w, h, c] = p
  const y = base - h
  if (k === 'can')
    return <g><rect x={x} y={y} width={w} height={h} rx={5} fill={c} /><path d={`M${x} ${y + 7}h${w}M${x} ${base - 7}h${w}`} strokeWidth={1.5} /></g>
  if (k === 'bottle')
    return (
      <g>
        <path d={`M${x + w * 0.3} ${y}h${w * 0.4}v${h * 0.22}q${w * 0.3} ${h * 0.08} ${w * 0.3} ${h * 0.25}V${base}H${x}V${y + h * 0.47}q0 ${-h * 0.17} ${w * 0.3} ${-h * 0.25}z`} fill={c} />
        <rect x={x} y={y + h * 0.56} width={w} height={h * 0.22} fill={WHITE} strokeWidth={1.5} />
      </g>
    )
  if (k === 'bag')
    return <g><path d={`M${x} ${y + 4}q${w / 2} 6 ${w} 0v${h - 4}H${x}z`} fill={c} /><circle cx={x + w / 2} cy={y + h * 0.56} r={w * 0.22} fill={WHITE} strokeWidth={1.5} /></g>
  if (k === 'book')
    return <g><rect x={x} y={y} width={w} height={h} rx={1.5} fill={c} /><path d={`M${x + 3} ${y + 8}h${w - 6}M${x + 3} ${y + 13}h${w - 6}`} strokeWidth={1.5} /></g>
  return <g><rect x={x} y={y} width={w} height={h} rx={3} fill={c} /><rect x={x + 4} y={y + h * 0.3} width={w - 8} height={h * 0.32} rx={2} fill={WHITE} strokeWidth={1.5} /></g>
}

function ProductRow({ x, base, items, gap = 3 }: { x: number; base: number; items: P[]; gap?: number }) {
  let cx = x
  return (
    <g opacity={0.62}>
      {items.map((p, i) => {
        const el = <Product key={i} x={cx} base={base} p={p} />
        cx += p[1] + gap
        return el
      })}
    </g>
  )
}

const TIER1: P[] = [['box', 34, 50, C.pink], ['box', 34, 56, C.mint], ['can', 22, 44, C.yellow], ['can', 22, 44, C.blue], ['bag', 40, 58, C.peach], ['book', 14, 60, C.blue], ['book', 12, 54, C.pink], ['book', 16, 62, C.yellow], ['box', 38, 46, WHITE], ['bottle', 22, 60, C.mint], ['bottle', 22, 60, C.pink], ['bag', 40, 54, C.yellow], ['can', 22, 40, C.peach]]
const TIER2: P[] = [['bag', 42, 62, C.yellow], ['can', 22, 46, C.pink], ['can', 22, 46, C.mint], ['box', 40, 54, C.blue], ['book', 14, 66, C.peach], ['book', 14, 60, C.mint], ['bottle', 24, 70, C.yellow], ['box', 36, 48, C.pink], ['bag', 40, 60, C.mint], ['box', 34, 66, WHITE], ['can', 22, 44, C.blue], ['bottle', 22, 64, C.peach], ['book', 13, 58, C.pink]]
const TIER3: P[] = [['box', 44, 60, C.mint], ['bag', 40, 64, C.pink], ['book', 16, 70, C.yellow], ['book', 14, 62, C.blue], ['book', 15, 66, C.peach], ['can', 24, 48, C.yellow], ['box', 40, 52, C.peach], ['bottle', 24, 72, C.blue], ['bottle', 24, 72, C.mint], ['bag', 42, 58, C.yellow], ['box', 36, 64, C.pink], ['can', 22, 44, C.mint]]
const drinks = (cs: string[]): P[] => cs.map((c, i) => [i % 3 === 1 ? 'bottle' : 'can', 20, i % 3 === 1 ? 56 : 42, c])

type Mode = 'hi' | 'read' | 'rest'
interface Props {
  found: Set<string>
  placements: Record<string, string>
  storeName: string
  stamps: number
  book?: Book
  onBook: () => void
  /** 벽의 이벤트 포스터(스탬프 안내)를 눌렀을 때 */
  onEvent?: () => void
}

export default function StoreScene({ found, placements, storeName, stamps, book, onBook, onEvent }: Props) {
  const [act, setAct] = useState<Record<string, { mode: Mode; n: number }>>({})
  const [bubble, setBubble] = useState<{ id: string; text: string } | null>(null)
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])

  const coverAsset = useAssetUrl(book?.coverAssetId)
  const cover = coverAsset || book?.coverUrl || ''

  const now = new Date()
  const night = now.getHours() >= 19 || now.getHours() < 6
  const hAng = ((now.getHours() % 12) + now.getMinutes() / 60) * 30
  const mAng = now.getMinutes() * 6

  const poke = (c: Character) => {
    const order: Mode[] = ['hi', 'read', 'rest']
    const cur = act[c.id]
    const mode = order[cur ? (order.indexOf(cur.mode) + 1) % 3 : 0]
    setAct((a) => ({ ...a, [c.id]: { mode, n: (cur?.n ?? 0) + 1 } }))
    setBubble({ id: c.id, text: c.lines[mode] })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setBubble(null), 2600)
  }

  const placed = CHARACTERS.filter((c) => found.has(c.id)).map((c) => {
    const slot = SLOTS[placements[c.id]] ?? SLOTS[c.slot]
    const w = slot.w
    const h = (w * 110) / 120
    return { c, slot, w, h, x: slot.x - w / 2, y: slot.y - h * 0.915 }
  })
  const bubbleOf = bubble && placed.find((p) => p.c.id === bubble.id)

  return (
    <svg className="store-svg" viewBox="0 0 1200 700" role="img" aria-label={`${storeName} 편의점 내부`}>
      <defs>
        <filter id="sk" x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="11" />
          <feDisplacementMap in="SourceGraphic" scale="1.8" />
        </filter>
        <pattern id="tile" width="96" height="96" patternUnits="userSpaceOnUse">
          <rect width="96" height="96" fill="#FBF7E9" /><rect width="48" height="48" fill="#D3E5DE" /><rect x="48" y="48" width="48" height="48" fill="#D3E5DE" />
        </pattern>
        <pattern id="wallp" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect width="44" height="44" fill="#FAF0D4" /><rect width="22" height="44" fill="#F8EBC9" />
        </pattern>
        <pattern id="chk" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill={WHITE} /><rect width="10" height="10" fill={C.pink} /><rect x="10" y="10" width="10" height="10" fill={C.pink} />
        </pattern>
      </defs>

      {/* ── 손그림처럼 살짝 흔들리는 배경 ── */}
      <g filter="url(#sk)" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" fill="none">
        <rect x="-10" y="-10" width="1220" height="532" fill="url(#wallp)" stroke="none" />
        <rect x="-10" y="520" width="1220" height="190" fill="url(#tile)" stroke="none" />
        <rect x="-10" y="508" width="1220" height="14" fill={C.wood} />

        {/* 천장 띠 (간판과 같은 삼색) */}
        <rect x="-10" y="-10" width="1220" height="56" fill={WHITE} />
        <rect x="-10" y="20" width="1220" height="12" fill="#2F6B58" stroke="none" />
        <rect x="-10" y="35" width="1220" height="7" fill={C.peach} stroke="none" />
        <path d="M-10 46h1220" />

        {/* 형광등 */}
        {[150, 1010].map((x) => (
          <g key={x}>
            <path d={`M${x - 62} 46v16M${x + 62} 46v16`} strokeWidth={1.8} />
            <rect x={x - 84} y="62" width="168" height="13" rx="6.5" fill="#FFFBE6" />
            <path d={`M${x - 70} 84l-5 9M${x} 86v10M${x + 70} 84l5 9`} strokeWidth={1.8} stroke="#E9C96A" />
          </g>
        ))}

        {/* 볼록거울 */}
        <path d="M330 46l22 34" strokeWidth={1.8} />
        <circle cx="356" cy="100" r="27" fill="#DCEAF0" />
        <path d="M340 92q14-14 30-4" stroke={WHITE} strokeWidth={4} />
        <path d="M343 112q13 8 27 0" strokeWidth={1.5} opacity={0.5} />

        {/* 이벤트 포스터 */}
        <rect x="826" y="64" width="96" height="100" rx="3" fill={WHITE} />
        <rect x="826" y="64" width="96" height="24" rx="3" fill={C.yellow} />
        <path d="M838 58l8 12M910 58l-8 12" stroke={C.pink} strokeWidth={7} opacity={0.9} />

        {/* 간판 */}
        <path d="M470 60v26M730 60v26" />
        <rect x="400" y="84" width="400" height="74" rx="8" fill={WHITE} />
        <rect x="408" y="92" width="384" height="58" rx="4" strokeWidth={1.5} />
        <g transform="translate(428 106)">
          <path d="M0 4q10-5 20 0q10-5 20 0v22q-10-5-20 0q-10-5-20 0z" fill={C.yellow} /><path d="M20 4v22" />
        </g>

        {/* 창문 */}
        <rect x="50" y="180" width="230" height="230" rx="6" fill={C.wood} />
        <rect x="64" y="194" width="202" height="202" fill={night ? '#6F80A6' : C.blue} />
        {night ? (
          <>
            <path d="M228 216q-22 4-22 24t22 24q-10-8-10-24t10-24z" fill={C.yellow} />
            <path d="M96 226v8M92 230h8M150 262v6M147 265h6M118 300v6M115 303h6" strokeWidth={1.8} stroke={WHITE} />
            <rect x="64" y="368" width="202" height="28" fill="#55668E" />
          </>
        ) : (
          <>
            <circle cx="226" cy="236" r="19" fill={C.yellow} />
            <path d="M84 262q4-15 19-11q9-13 24-2q14 0 13 13z" fill={WHITE} />
            <path d="M176 318q3-11 14-8q8-10 19-1q10 0 9 9z" fill={WHITE} />
            <rect x="64" y="368" width="202" height="28" fill={C.mint} />
          </>
        )}
        {/* 창밖 파라솔 테이블 */}
        <path d="M214 322v62" />
        <path d="M166 328q48-54 96 0z" fill={C.peach} />
        <path d="M199 328q3-24 15-30q12 6 15 30z" fill={WHITE} strokeWidth={1.8} />
        <rect x="190" y="352" width="48" height="6" rx="2" fill={WHITE} strokeWidth={1.8} />
        <path d="M180 384v-14h12v14M236 384v-14h12v14" fill={C.blue} strokeWidth={1.8} />
        <path d="M165 194v202M64 295h202" />
        <circle cx="96" cy="350" r="19" fill={C.peach} />
        <rect x="38" y="406" width="254" height="14" rx="3" fill={C.wood} />
        <path d="M92 194v26M130 194v26" strokeWidth={1.5} />
        <rect x="78" y="220" width="66" height="28" rx="4" fill={C.yellow} />

        {/* 과일 상자 */}
        <circle cx="84" cy="444" r="13" fill="#C9DD9A" /><circle cx="165" cy="442" r="14" fill="#C9DD9A" /><circle cx="250" cy="444" r="13" fill="#C9DD9A" />
        <rect x="58" y="452" width="214" height="58" fill={C.wood} />
        <path d="M58 471h214M58 490h214M96 452v58M234 452v58" strokeWidth={1.8} />
        <rect x="136" y="462" width="58" height="24" rx="3" fill={WHITE} />

        {/* 진열대 */}
        <rect x="310" y="176" width="400" height="344" rx="4" fill={C.cream} />
        <rect x="310" y="176" width="400" height="24" rx="4" fill={C.pink} />
        <ProductRow x={324} base={282} items={TIER1} />
        <ProductRow x={324} base={396} items={TIER2} />
        <ProductRow x={326} base={508} items={TIER3} />
        {[282, 396, 508].map((y) => (
          <g key={y}>
            <rect x="304" y={y} width="412" height="12" rx="2" fill={C.wood} />
            {[340, 436, 532, 628].map((x) => <rect key={x} x={x} y={y + 2} width="26" height="9" rx="1.5" fill={WHITE} strokeWidth={1.3} />)}
          </g>
        ))}

        {/* POP */}
        <path d="M686 294v10M418 408v10" strokeWidth={1.5} />
        <circle cx="686" cy="322" r="19" fill="#D9694F" />
        <circle cx="418" cy="436" r="19" fill={C.yellow} />

        {/* 냉장고 */}
        <rect x="740" y="176" width="200" height="344" rx="8" fill="#EEF4F1" />
        <rect x="741.5" y="177.5" width="197" height="34" rx="7" fill={C.blue} stroke="none" />
        <path d="M740 212h200" />
        <rect x="754" y="222" width="172" height="278" fill="#DDEBEE" />
        <ProductRow x={760} base={296} items={drinks([C.pink, C.yellow, C.mint, C.peach, C.blue, C.pink, WHITE])} gap={4} />
        <ProductRow x={760} base={392} items={drinks([C.yellow, C.mint, C.blue, C.pink, C.peach, C.yellow, C.mint])} gap={4} />
        <ProductRow x={760} base={488} items={drinks([C.blue, C.peach, C.pink, C.mint, C.yellow, WHITE, C.blue])} gap={4} />
        {[296, 392, 488].map((y) => <rect key={y} x="754" y={y} width="172" height="7" fill={WHITE} strokeWidth={1.8} />)}
        <path d="M840 222v278" />
        <rect x="827" y="330" width="7" height="46" rx="3.5" fill={INK} stroke="none" /><rect x="846" y="330" width="7" height="46" rx="3.5" fill={INK} stroke="none" />

        {/* 벽시계 */}
        <circle cx="1150" cy="210" r="30" fill={WHITE} />
        <path d="M1150 185v5M1150 230v5M1125 210h5M1170 210h5" strokeWidth={1.8} />
        <path d="M1150 210v-15" transform={`rotate(${hAng} 1150 210)`} strokeWidth={3} />
        <path d="M1150 210v-21" transform={`rotate(${mAng} 1150 210)`} strokeWidth={2} />

        {/* 계산대 · 온장고 · 계산기 */}
        <rect x="956" y="270" width="148" height="130" rx="6" fill="#FFF6DD" />
        <rect x="956" y="331" width="148" height="6" fill={C.wood} strokeWidth={1.8} />
        <rect x="948" y="256" width="164" height="20" rx="5" fill={C.peach} />
        <path d="M1116 398v-40q0-6 6-6h58q6 0 6 6v40z" fill={C.pink} />
        <rect x="1124" y="318" width="54" height="30" rx="4" fill={INK} />
        <path d="M1130 362h8M1146 362h8M1162 362h8M1130 376h8M1146 376h8M1162 376h8" strokeWidth={3.4} />
        <rect x="950" y="412" width="240" height="110" fill={C.mint} />
        <rect x="951.5" y="430" width="237" height="20" fill="url(#chk)" stroke="none" />
        <path d="M950 430h240M950 450h240" strokeWidth={1.8} />
        <rect x="942" y="398" width="256" height="16" rx="3" fill={C.wood} />
        <rect x="1040" y="466" width="60" height="38" rx="3" fill={WHITE} />
        <path d="M1050 476v18M1055 476v18M1062 476v18M1066 476v18M1073 476v18M1080 476v18M1084 476v18M1090 476v18" strokeWidth={1.6} />

        {/* 바닥 소품: 바구니, 매트 */}
        <path d="M112 600q38-44 76 0" /><path d="M100 598h100l-9 52h-82z" fill={C.peach} />
        <path d="M104 616h92M107 633h86M128 598l4 52M150 598v52M172 598l-4 52" strokeWidth={1.5} />
        <rect x="470" y="606" width="230" height="62" rx="6" fill={C.pink} />
        <rect x="479" y="614" width="212" height="46" rx="3" strokeWidth={1.5} strokeDasharray="5 5" />

        {/* 입간판 (지금 읽는 책) */}
        <path d="M992 676v12M1100 676v12" />
        <path d="M986 546h120l8 130H978z" fill={WHITE} />
      </g>

      {/* ── 글자 ── */}
      <text x="612" y="136" textAnchor="middle" fontSize={storeName.length > 10 ? 30 : 40} letterSpacing={storeName.length > 10 ? 2 : 5} fill={INK}>{storeName}</text>
      <text x="111" y="240" textAnchor="middle" fontSize="15" fill={INK} letterSpacing="1">OPEN</text>
      <text x="165" y="479" textAnchor="middle" fontSize="13" fill={INK} letterSpacing="1">FRUIT</text>
      <text x="510" y="194" textAnchor="middle" fontSize="13" fill={INK} letterSpacing="3">MEAL · DESSERT · SNACK</text>
      <text x="840" y="200" textAnchor="middle" fontSize="15" fill={INK} letterSpacing="3">COLD DRINK</text>
      <text x="1030" y="271" textAnchor="middle" fontSize="13" fill={INK} letterSpacing="3">HOT SNACK</text>
      <text x="585" y="645" textAnchor="middle" fontSize="20" fill={INK} letterSpacing="6">WELCOME</text>
      <text x="96" y="356" textAnchor="middle" fontSize="18" fill={INK} letterSpacing="0.5">24H</text>
      <text x="686" y="328" textAnchor="middle" fontSize="16" fill={WHITE}>1+1</text>
      <text x="418" y="442" textAnchor="middle" fontSize="16" fill={INK}>2+1</text>
      <text className="mono-t" x="1151" y="339" textAnchor="middle" fontSize="15" fontWeight="600" fill={C.mint}>{'★' + String(stamps).padStart(2, '0')}</text>

      {/* ── 이벤트 포스터: 스탬프 안내 ── */}
      <g className="sc-click" onClick={onEvent} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onEvent?.()} aria-label="스탬프 5개로 새 친구 발견하기">
        <rect x="826" y="64" width="96" height="100" fill="transparent" />
        <text x="874" y="82" textAnchor="middle" fontSize="14" fill={INK} letterSpacing="2">EVENT</text>
        <text className="mono-t" x="874" y="118" textAnchor="middle" fontSize="23" fontWeight="600" fill={INK}>★×5</text>
        <text x="874" y="140" textAnchor="middle" fontSize="13" fill={INK}>새 친구 1명</text>
        <text className="mono-t" x="874" y="155" textAnchor="middle" fontSize="8.5" fill="#66655B" letterSpacing="0.5">STAMP → FRIEND</text>
      </g>

      {/* ── 입간판 내용 ── */}
      <g className="sc-click" onClick={onBook} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onBook()} aria-label={book ? `지금 읽는 책: ${book.title}` : '책 고르러 가기'}>
        <rect x="978" y="546" width="136" height="130" fill="transparent" />
        <text className="mono-t" x="1046" y="566" textAnchor="middle" fontSize="10" letterSpacing="1.5" fill={INK}>NOW READING</text>
        {book ? (
          <>
            {cover ? (
              <image href={cover} x="1017" y="574" width="58" height="84" preserveAspectRatio="xMidYMid slice" />
            ) : (
              <rect x="1017" y="574" width="58" height="84" fill={C.mint} />
            )}
            <rect x="1017" y="574" width="58" height="84" fill="none" stroke={INK} strokeWidth={2} />
            {!cover && <text className="hand-t" x="1046" y="622" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>{book.title.slice(0, 4)}</text>}
            <text className="mono-t" x="1046" y="671" textAnchor="middle" fontSize="9" fill={INK}>{book.totalPages ? `p.${book.currentPage} / ${book.totalPages}` : `p.${book.currentPage}`}</text>
          </>
        ) : (
          <>
            <text className="hand-t" x="1046" y="610" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK}>오늘의 책을</text>
            <text className="hand-t" x="1046" y="632" textAnchor="middle" fontSize="18" fontWeight="700" fill={INK}>골라 주세요</text>
            <path d="M1046 644v16M1038 652h16" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
          </>
        )}
      </g>

      {/* ── 캐릭터 ── */}
      {placed.map(({ c, slot, w, h, x, y }, i) => {
        const a = act[c.id]
        return (
          <g
            key={c.id + (a?.n ?? 0)} className={`sc-char ${a?.mode ?? ''}`} style={{ animationDelay: a ? undefined : `${-(i * 0.47) % 3.6}s` }}
            onClick={() => poke(c)} role="button" tabIndex={0} aria-label={`${c.name}에게 말 걸기`}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), poke(c))}
          >
            <rect x={x} y={y} width={w} height={h} fill="transparent" />
            <image href={characterImage(c.image)} x={x} y={y} width={w} height={h} />
            {a?.mode === 'read' && (
              <g transform={`translate(${slot.x - w * 0.24} ${slot.y - h * 0.4}) scale(${w / 76})`} stroke={INK} strokeWidth={2.2} strokeLinejoin="round">
                <path d="M0 4q9-5 18 0q9-5 18 0v19q-9-5-18 0q-9-5-18 0z" fill={C.blue} /><path d="M18 4v19" />
              </g>
            )}
            {a?.mode === 'rest' && <text className="hand-t sc-z" x={slot.x + w * 0.32} y={y + 8} fontSize="20" fontWeight="700" fill={INK}>z</text>}
          </g>
        )
      })}

      {/* 냉장고 유리 반사 */}
      <path d="M776 234l-11 30M912 414l-12 36" stroke={WHITE} strokeWidth={4} strokeLinecap="round" opacity={0.9} pointerEvents="none" />

      {/* ── 말풍선 ── */}
      {bubble && bubbleOf && (() => {
        const tw = Math.max(64, bubble.text.length * 14.5 + 28)
        const bx = clamp(bubbleOf.slot.x - tw / 2, 8, 1192 - tw)
        const by = Math.max(6, bubbleOf.y - 42)
        const tx = clamp(bubbleOf.slot.x, bx + 16, bx + tw - 16)
        return (
          <g className="sc-bubble" key={bubble.id + bubble.text}>
            <path d={`M${tx - 7} ${by + 33}l7 9l7-9z`} fill={WHITE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
            <rect x={bx} y={by} width={tw} height={34} rx={12} fill={WHITE} stroke={INK} strokeWidth={2} />
            <path d={`M${tx - 5.5} ${by + 33.5}h11`} stroke={WHITE} strokeWidth={3} />
            <text className="hand-t" x={bx + tw / 2} y={by + 23} textAnchor="middle" fontSize="17" fontWeight="700" fill={INK}>{bubble.text}</text>
          </g>
        )
      })()}
    </svg>
  )
}
