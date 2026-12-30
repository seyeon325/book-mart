// BOOK MART 캐릭터·스티커 SVG 에셋 생성 스크립트
// 실행: npm run gen:characters
// 결과물은 src/assets/characters/*.svg, src/assets/stickers/*.svg 에 저장된다.
// 생성된 SVG는 독립 파일이므로, 직접 그린 그림(같은 파일명의 .svg/.png)으로 그대로 교체할 수 있다.
//
// 조형 규칙
//  - 음식 자체가 몸통 (머리·몸 구분 없음), 가로로 넓고 낮은 비율
//  - 굵기가 일정한 짙은 녹먹색 외곽선, 명암 없는 플랫 컬러, 큰 면 위주의 최소한의 디테일
//  - 팔다리는 몸 색과 같은 작은 동그라미
//  - 넓게 벌어진 점 눈 + 작은 미소. 볼터치 없음
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const K = '#2B3631' // 외곽선
const W = '#FFFDF8'
const SW = 3.2

const wrap = (body, vb = '0 0 120 110', defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs ? `<defs>${defs}</defs>` : ''}<g stroke="${K}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</g></svg>\n`

const nub = (x, y, fill, r = 4.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
/** 발 두 개 + 팔 두 개 (몸보다 먼저 그려 반쯤 가려지게 한다) */
const limbs = (fill, feet, arms = []) =>
  feet.map(([x, y]) => nub(x, y, fill)).join('') + arms.map(([x, y]) => nub(x, y, fill)).join('')
const face = (cx, cy, gap = 11, mw = 5) =>
  `<circle cx="${cx - gap}" cy="${cy}" r="2.7" fill="${K}" stroke="none"/><circle cx="${cx + gap}" cy="${cy}" r="2.7" fill="${K}" stroke="none"/>` +
  `<path d="M${cx - mw} ${cy + 11}q${mw} ${mw} ${mw * 2} 0" stroke-width="2.8"/>`

const C = {}
const D = {} // 캐릭터별 defs (clipPath 등)

C.onigiri =
  limbs(W, [[48, 93], [72, 93]], [[19, 62], [101, 62]]) +
  `<path d="M60 18q11 0 19 14l22 36q9 22-12 22H31q-21 0-12-22l22-36q8-14 19-14z" fill="${W}"/>` +
  `<path d="M44 90V70q0-4 4-4h24q4 0 4 4v20z" fill="#2F3D36"/>` +
  face(60, 44)

C.gimbap =
  limbs('#2F3D36', [[48, 92], [72, 92]], [[14, 56], [106, 56]]) +
  `<ellipse cx="60" cy="55" rx="44" ry="36" fill="#2F3D36"/>` +
  `<ellipse cx="60" cy="55" rx="34.5" ry="27" fill="${W}" stroke-width="2.6"/>` +
  `<circle cx="47" cy="41" r="6" fill="#FBD27C" stroke-width="2.4"/><circle cx="61" cy="37" r="6" fill="#F0A064" stroke-width="2.4"/><circle cx="74" cy="42" r="5.5" fill="#A9CF8A" stroke-width="2.4"/>` +
  face(60, 57, 10)

C.sandwich =
  limbs('#FBEBC6', [[48, 93], [72, 93]], [[19, 46], [101, 46]]) +
  `<path d="M22 58V36q0-14 14-14h48q14 0 14 14v22z" fill="#FBEBC6"/>` +
  `<path d="M22 71h76v8q0 11-11 11H33q-11 0-11-11z" fill="#FBEBC6"/>` +
  `<path d="M20 64h80v8H20z" fill="#EFA9B0" stroke-width="2.6"/>` +
  `<path d="M18 58q6-5 12 0t12 0t12 0t12 0t12 0t12 0t12 0v7H18z" fill="#A9CF8A" stroke-width="2.6"/>` +
  face(60, 36)

C.dosirak =
  limbs('#E9AA84', [[46, 93], [74, 93]], [[11, 60], [109, 60]]) +
  `<rect x="14" y="28" width="92" height="62" rx="13" fill="#E9AA84"/>` +
  `<rect x="22" y="36" width="46" height="46" rx="7" fill="${W}" stroke-width="2.6"/>` +
  `<rect x="73" y="36" width="25" height="20" rx="6" fill="#FBD27C" stroke-width="2.6"/>` +
  `<rect x="73" y="61" width="25" height="21" rx="6" fill="#A9CF8A" stroke-width="2.6"/>` +
  face(45, 52, 9, 4.5)

D.goguma = `<clipPath id="g"><ellipse cx="60" cy="56" rx="50" ry="30" transform="rotate(-8 60 56)"/></clipPath>`
C.goguma =
  limbs('#C9788F', [[50, 87], [71, 85]], [[11, 67], [109, 43]]) +
  `<ellipse cx="60" cy="56" rx="50" ry="30" transform="rotate(-8 60 56)" fill="#C9788F"/>` +
  `<path clip-path="url(#g)" d="M33 10q-4 60 24 62h12q26-4 22-66z" fill="#FBD27C"/>` +
  `<ellipse cx="60" cy="56" rx="50" ry="30" transform="rotate(-8 60 56)"/>` +
  `<path d="M17 59q4-3 8 0M96 50q4-3 8 0" stroke-width="2.6"/>` +
  face(62, 40)

C.hoppang =
  limbs(W, [[48, 93], [72, 93]], [[11, 70], [109, 70]]) +
  `<path d="M12 76q-2-52 48-54q50 2 48 54q0 14-16 14H28q-16 0-16-14z" fill="${W}"/>` +
  `<path d="M60 23v9M51 25l3 8M69 25l-3 8" stroke-width="2.6"/>` +
  face(60, 54, 12)

C.bungeoppang =
  limbs('#EBB36B', [[40, 87], [62, 88]]) +
  `<path d="M10 56q6-28 42-30q26 0 38 16l20-14q5 28 0 56l-20-14q-12 16-38 16q-36-2-42-30z" fill="#EBB36B"/>` +
  `<path d="M90 42q-6 14 0 28M64 46q7 10 0 20M76 51q5 5 0 10" stroke-width="2.6"/>` +
  face(31, 49, 9, 4.5)

C.eomuk =
  limbs('#EDC38A', [[48, 89], [72, 89]]) +
  `<rect x="2" y="53" width="24" height="6" rx="3" fill="#E8CFA3" stroke-width="2.6"/><rect x="94" y="53" width="24" height="6" rx="3" fill="#E8CFA3" stroke-width="2.6"/>` +
  `<path d="M22 32q9-7 19 0t19 0t19 0t19 0v48q-9 7-19 0t-19 0t-19 0t-19 0z" fill="#EDC38A"/>` +
  face(60, 49)

C.pudding =
  limbs('#FBDD8A', [[48, 93], [72, 93]], [[13, 68], [107, 68]]) +
  `<path d="M38 26h44q8 0 11 8l14 44q3 12-10 12H23q-13 0-10-12l14-44q3-8 11-8z" fill="#FBDD8A"/>` +
  `<path d="M38 26h44q8 0 11 8l2 6q-33-6-66 0l-2-6q3-8 11-8z" fill="#B5744A"/>` +
  face(60, 54)

C.donut =
  limbs('#EBC083', [[48, 91], [72, 91]], [[12, 58], [108, 58]]) +
  `<ellipse cx="60" cy="56" rx="46" ry="34" fill="#EBC083"/>` +
  `<path d="M18 54q0-30 42-30t42 30q-2 16-9 18q-6 4-12-2q-8 8-16 2q-8 6-14 0q-8 6-14-2q-6 4-10-4q-5-4-9-12z" fill="#F4BCC8" stroke-width="2.6"/>` +
  `<ellipse cx="60" cy="36" rx="8" ry="4.6" fill="#FBF7E9" stroke-width="2.6"/>` +
  face(60, 50)

C.creambread =
  limbs('#EFC27C', [[48, 92], [72, 92]], [[10, 56], [110, 56]]) +
  `<ellipse cx="60" cy="56" rx="48" ry="33" fill="#EFC27C"/>` +
  `<path d="M24 66q6 6 12 0t12 0t12 0t12 0t12 0t12 0q4 8-6 12q-30 8-60 0q-10-4-6-12z" fill="${W}" stroke-width="2.6"/>` +
  face(60, 43)

C.icecream =
  limbs('#BFD9D1', [[50, 93], [70, 93]], [[25, 72], [95, 72]]) +
  `<path d="M28 58q-4-36 32-38q36 2 32 38z" fill="#F4BCC8"/>` +
  `<path d="M26 58h68l-6 26q-1 6-7 6H39q-6 0-7-6z" fill="#BFD9D1"/>` +
  `<rect x="22" y="54" width="76" height="9" rx="4.5" fill="${W}"/>` +
  face(60, 36, 10)

C.strawberrymilk =
  limbs('#F4BCC8', [[48, 93], [72, 93]], [[21, 66], [99, 66]]) +
  `<rect x="38" y="18" width="44" height="9" rx="2" fill="${W}"/>` +
  `<path d="M28 42l10-16h44l10 16z" fill="${W}"/>` +
  `<rect x="24" y="42" width="72" height="48" rx="7" fill="#F4BCC8"/>` +
  `<circle cx="60" cy="34" r="3.6" fill="#D9694F" stroke-width="2.2"/>` +
  face(60, 59)

C.bananamilk =
  limbs('#FBE7A0', [[48, 91], [72, 91]], [[19, 64], [101, 64]]) +
  `<path d="M38 30h44v8q16 6 16 24q0 14-8 26H30q-8-12-8-26q0-18 16-24z" fill="#FBE7A0"/>` +
  `<rect x="35" y="20" width="50" height="11" rx="4" fill="#A9CF8A"/>` +
  face(60, 55)

C.coffee =
  limbs(W, [[50, 93], [70, 93]], [[26, 62], [94, 62]]) +
  `<path d="M26 34h68l-7 50q-1 6-7 6H40q-6 0-7-6z" fill="${W}"/>` +
  `<path d="M28 48h64l-4 28H32z" fill="#C89B6D" stroke-width="2.6"/>` +
  `<path d="M31 27v-4q0-3 3-3h52q3 0 3 3v4" fill="#7A5F4C"/>` +
  `<rect x="22" y="26" width="76" height="9" rx="4" fill="#7A5F4C"/>` +
  face(60, 55, 10, 4.5)

C.juice =
  limbs('#F6B45E', [[48, 93], [72, 93]], [[21, 62], [99, 62]]) +
  `<path d="M76 30V15l12-6" stroke-width="8"/><path d="M76 30V15l12-6" stroke="${W}" stroke-width="2.8"/>` +
  `<rect x="24" y="30" width="72" height="60" rx="9" fill="#F6B45E"/>` +
  `<path d="M24 41h72" stroke-width="2.6"/>` +
  face(60, 57)

C.gyul =
  limbs('#F5A94E', [[48, 92], [72, 92]], [[12, 60], [108, 60]]) +
  `<ellipse cx="60" cy="58" rx="46" ry="32" fill="#F5A94E"/>` +
  `<path d="M60 27v-6" /><path d="M60 24q5-13 19-10q-3 12-19 10z" fill="#A9CF8A" stroke-width="2.6"/>` +
  face(60, 52)

C.peach =
  limbs('#F7C3C0', [[48, 91], [72, 91]], [[16, 62], [104, 62]]) +
  `<path d="M60 30q-22-12-38 6q-12 18 2 36q14 16 36 16q22 0 36-16q14-18 2-36q-16-18-38-6z" fill="#F7C3C0"/>` +
  `<path d="M60 30q-4 6-3 12" stroke-width="2.6"/>` +
  `<path d="M62 28q8-14 22-10q-4 12-22 10z" fill="#A9CF8A" stroke-width="2.6"/>` +
  face(60, 56)

C.chips =
  limbs('#FBDD8A', [[48, 89], [72, 89]], [[18, 64], [102, 64]]) +
  `<path d="M22 26q38 6 76 0q6 30 0 62q-38-6-76 0q-6-32 0-62z" fill="#FBDD8A"/>` +
  `<path d="M20 37q40 6 80 0v12q-40 6-80 0z" fill="#D9694F" stroke-width="2.6"/>` +
  face(60, 61)

C.cookie =
  limbs('#E3B47A', [[46, 91], [70, 91]], [[13, 60], [103, 66]]) +
  `<path d="M60 24q20 0 34 10q-10 4-6 12q4 8 14 6q2 20-12 28q-14 8-30 8q-20 0-32-9q-14-10-14-24q0-14 14-23q12-8 32-8z" fill="#E3B47A"/>` +
  `<circle cx="34" cy="42" r="4" fill="#6B4A36" stroke="none"/><circle cx="72" cy="35" r="3.6" fill="#6B4A36" stroke="none"/><circle cx="88" cy="70" r="4" fill="#6B4A36" stroke="none"/><circle cx="28" cy="68" r="3.4" fill="#6B4A36" stroke="none"/><circle cx="60" cy="80" r="3" fill="#6B4A36" stroke="none"/>` +
  face(55, 52)

// ── 데코 스티커 (노트 에디터용) ─────────────────────────────
const S = {}
S.star = `<path d="M40 8l9 20 22 2-17 15 6 22-20-12-20 12 6-22L9 30l22-2z" fill="#FBDD8A"/>`
S.heart = `<path d="M40 68Q8 46 12 26q4-14 18-10q7 2 10 10q3-8 10-10q14-4 18 10q4 20-28 42z" fill="#F4BCC8"/>`
S.cloud = `<path d="M20 58q-14 0-12-13q2-10 13-9q2-14 17-14q13 0 17 12q14-2 16 11q1 13-13 13z" fill="#B9D1E5"/>`
S.flower = `<path d="M40 12q10 0 9 12q10-7 16 2t-5 14q11 5 5 14t-16 2q1 12-9 12t-9-12q-10 7-16-2t5-14q-11-5-5-14t16-2q-1-12 9-12z" fill="#F4BCC8"/><circle cx="40" cy="40" r="7" fill="#FBDD8A" stroke-width="2.6"/>`
S.burst = `<path d="M40 6l8 12 13-6 1 14 14 3-8 11 8 11-14 3-1 14-13-6-8 12-8-12-13 6-1-14-14-3 8-11-8-11 14-3 1-14 13 6z" fill="#E9AA84"/><path d="M30 42l7 7 14-16" stroke-width="3.4"/>`
S.moon = `<path d="M52 10q-30 2-32 30q2 28 32 30q-16-10-16-30t16-30z" fill="#FBDD8A"/><path d="M62 22v8M58 26h8" stroke-width="2.4"/>`
S.clover = `<path d="M40 40q-16-22-2-28q10-2 2 28q22-16 28-2q2 10-28 2q16 22 2 28q-10 2-2-28q-22 16-28 2q-2-10 28-2z" fill="#BFD9D1"/>`
S.tape = `<path d="M6 30l4-4-4-4 4-4h60l4 4-4 4 4 4-4 4 4 4-4 4H10l-4-4 4-4z" fill="#BFD9D1"/><path d="M22 26v16M36 26v16M50 26v16M64 26v16" stroke="${W}" stroke-width="4"/>`

const out = (dir, name, svg) => {
  const p = join(root, 'src', 'assets', dir)
  mkdirSync(p, { recursive: true })
  writeFileSync(join(p, `${name}.svg`), svg)
}
Object.keys(C).forEach((k) => out('characters', k, wrap(C[k], '0 0 120 110', D[k])))
Object.keys(S).forEach((k) => out('stickers', k, wrap(S[k], '0 0 80 80')))

// 파비콘 (삼각김밥 점장)
mkdirSync(join(root, 'public'), { recursive: true })
writeFileSync(join(root, 'public', 'favicon.svg'), wrap(C.onigiri))
console.log(`characters: ${Object.keys(C).length}, stickers: ${Object.keys(S).length}`)
