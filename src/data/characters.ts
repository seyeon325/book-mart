import type { Character, CharacterCategory } from '../types'

/**
 * 캐릭터 데이터. UI·이미지와 분리되어 있어, 여기에 항목을 추가하고
 * src/assets/characters/ 에 같은 이름의 이미지 파일(svg/png/webp)을 넣으면 새 캐릭터가 등록된다.
 */
export const CATEGORIES: { id: CharacterCategory; name: string; en: string; color: string }[] = [
  { id: 'meal', name: '간편식', en: 'MEAL', color: 'var(--mint)' },
  { id: 'warm', name: '따뜻한 간식', en: 'HOT', color: 'var(--peach)' },
  { id: 'dessert', name: '디저트', en: 'DESSERT', color: 'var(--pink)' },
  { id: 'drink', name: '음료', en: 'DRINK', color: 'var(--blue)' },
  { id: 'snack', name: '과일 · 스낵', en: 'FRUIT & SNACK', color: 'var(--yellow)' },
]

const c = (
  no: number, id: string, name: string, category: CharacterCategory, slot: string,
  personality: string, hobby: string, intro: string, hi: string, read: string, rest: string,
): Character => ({ no, id, name, category, image: id, slot, personality, hobby, intro, lines: { hi, read, rest } })

export const CHARACTERS: Character[] = [
  c(1, 'onigiri', '삼각김밥', 'meal', 's1a', '과묵하고 성실한 점장', '진열대 줄 맞추기', '북마트의 점장. 말수는 적지만 책갈피는 절대 잃어버리지 않는다.', '어서 오세요.', '…한 장만 더.', '김이 눅눅해지기 전에 쉬자.'),
  c(2, 'gimbap', '김밥', 'meal', 's1b', '속이 꽉 찬 수다쟁이', '등장인물 관계도 그리기', '이야기가 여러 갈래로 말려 있는 소설을 좋아한다.', '오늘은 뭐 읽어?', '여기서 반전이라니!', '잠깐 눈 좀 붙일게.'),
  c(3, 'sandwich', '샌드위치', 'meal', 's1c', '겹겹이 생각하는 편', '책 사이에 메모 끼우기', '한 권을 읽으면 꼭 다른 두 권이 떠오른다.', '안녕, 한 입 할래?', '이 문단, 저 책이랑 겹치네.', '사이에 끼어서 쉬는 중.'),
  c(4, 'dosirak', '도시락', 'meal', 's1d', '칸칸이 정리하는 계획가', '목차 먼저 읽기', '읽을 책을 칸마다 나눠 담아 두어야 마음이 놓인다.', '준비됐어?', '오늘 분량은 여기까지.', '뚜껑 닫고 쉽니다.'),
  c(5, 'goguma', '군고구마', 'warm', 'w1a', '느리지만 속이 따뜻함', '겨울밤 오래 읽기', '천천히 익을수록 달다고 믿는다. 독서도 그렇다.', '따뜻할 때 와.', '음… 천천히 읽자.', '식는 중이야.'),
  c(6, 'hoppang', '호빵', 'warm', 'w1b', '폭신하고 다정함', '좋은 문장 소리 내어 읽기', '마음에 드는 문장을 만나면 김이 모락모락 난다.', '후우, 반가워.', '이 문장 참 좋다.', '찜기에서 한숨 자는 중.'),
  c(7, 'bungeoppang', '붕어빵', 'warm', 'w2a', '엉뚱한 상상가', '결말 미리 상상하기', '머리부터 읽을지 꼬리부터 읽을지 매번 고민한다.', '어, 왔어?', '꼬리부터 읽어 볼까.', '헤엄은 내일.'),
  c(8, 'eomuk', '어묵', 'warm', 'w2b', '한결같이 꼿꼿함', '한 권을 끝까지 읽기', '꼬치처럼 곧게, 읽던 책은 끝까지 읽는다.', '국물 있어요.', '끝까지 가 보자.', '국물에 담그는 중.'),
  c(9, 'pudding', '푸딩', 'dessert', 's2a', '잘 흔들리지만 무너지지 않음', '밑줄 긋기', '감동적인 장면에서는 온몸이 흔들린다.', '아, 안녕.', '어머, 떨려.', '가만히 있을래.'),
  c(10, 'donut', '도넛', 'dessert', 's2b', '빈틈이 매력', '여백에 낙서하기', '가운데가 비어 있어서 생각이 잘 통한다고 주장한다.', '동글동글 안녕.', '여백이 좋네.', '굴러가는 중… 아님.'),
  c(11, 'creambread', '크림빵', 'dessert', 's2c', '겉은 담백, 속은 달콤', '에세이 모으기', '무심해 보여도 다정한 글 앞에서는 크림이 샌다.', '응, 왔구나.', '속이 꽉 찬 글이야.', '부푸는 중이야.'),
  c(12, 'icecream', '아이스크림', 'dessert', 's2d', '시원시원한 직진형', '단숨에 완독하기', '녹기 전에 읽어야 한다며 늘 서두른다.', '빨리 와, 녹아!', '단숨에 읽자.', '냉동실 갈 시간.'),
  c(13, 'strawberrymilk', '딸기우유', 'drink', 'f1a', '상냥한 낭만파', '시집 읽기', '분홍빛 문장을 모아 둔 공책이 있다.', '안녕, 좋은 하루.', '예쁜 말이다.', '차갑게 쉬는 중.'),
  c(14, 'bananamilk', '바나나우유', 'drink', 'f1b', '느긋한 낙천가', '목욕 후 독서', '어떤 결말이든 일단 좋게 받아들인다.', '느긋하게 가자.', '괜찮은 이야기네.', '뚜껑 덮고 쿨쿨.'),
  c(15, 'coffee', '커피', 'drink', 'f2a', '밤에 강한 집중형', '새벽 독서', '어려운 책일수록 눈이 또렷해진다.', '한 잔 할래?', '집중, 집중.', '식히는 중.'),
  c(16, 'juice', '주스', 'drink', 'f2b', '상큼한 호기심', '새로운 분야 찾아 읽기', '처음 보는 분야의 책을 보면 빨대부터 꽂는다.', '상큼하게 안녕!', '이건 처음 알았어.', '쪼르륵… 쉬는 중.'),
  c(17, 'gyul', '귤', 'snack', 'c1a', '무던하고 둥근 성격', '이불 속 독서', '겨울이면 이불 속에서 책과 함께 발견된다.', '귤 까 줄까?', '한 쪽씩 읽자.', '이불 속이 최고.'),
  c(18, 'peach', '복숭아', 'snack', 'c1b', '쉽게 감동하는 편', '좋은 문장 필사하기', '조금만 좋은 문장을 봐도 볼이 빨개진다.', '어, 안녕…', '어쩜 이런 문장을.', '무르지 않게 쉬는 중.'),
  c(19, 'chips', '감자칩', 'snack', 's3a', '바삭한 유머 감각', '웃긴 문장 수집', '책장 넘기는 소리와 봉지 소리를 헷갈린다.', '바삭, 안녕!', '여기 진짜 웃겨.', '눅눅 금지, 휴식.'),
  c(20, 'cookie', '쿠키', 'snack', 's3b', '조금 부족해도 당당함', '읽다 만 책 다시 펴기', '한 입 베어 물린 채로도 완벽하다고 생각한다.', '한 입만… 아니, 안녕.', '어디까지 읽었더라.', '부스러기 줍는 중.'),
]

export const CHARACTER_MAP: Record<string, Character> = Object.fromEntries(CHARACTERS.map((x) => [x.id, x]))

// 이미지 에셋은 파일명으로 연결된다 (svg → png → webp 순으로 탐색)
const files = import.meta.glob('../assets/characters/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export function characterImage(image: string): string {
  for (const ext of ['svg', 'png', 'webp']) {
    const hit = files[`../assets/characters/${image}.${ext}`]
    if (hit) return hit
  }
  return ''
}

const stickerFiles = import.meta.glob('../assets/stickers/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export const DECO_STICKERS: { id: string; url: string }[] = Object.entries(stickerFiles).map(([path, url]) => ({
  id: 'deco:' + path.split('/').pop()!.replace(/\.\w+$/, ''),
  url,
}))
/** 스티커 id("deco:star" 또는 "char:onigiri") → 이미지 URL */
export function stickerUrl(id: string): string {
  if (id.startsWith('char:')) return characterImage(id.slice(5))
  return DECO_STICKERS.find((s) => s.id === id)?.url ?? ''
}
