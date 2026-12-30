import type { BlockType, Phase, Template, TemplateSeed } from '../types'

const s = (phase: Phase, type: BlockType, label = '', hint = ''): TemplateSeed => ({ phase, type, label, hint })

const BEFORE: TemplateSeed[] = [
  s('before', 'paragraph', '책을 선택한 이유', '어떻게 이 책을 만나게 되었나요?'),
  s('before', 'paragraph', '읽기 전 기대하는 점', '이 책에서 얻고 싶은 것'),
  s('before', 'paragraph', '관련된 배경지식', '이미 알고 있는 것, 함께 떠오르는 책'),
]
const AFTER: TemplateSeed[] = [
  s('after', 'paragraph', '전체 감상', '다 읽고 난 지금의 느낌'),
  s('after', 'paragraph', '핵심 내용', '이 책을 몇 문장으로 줄인다면'),
  s('after', 'paragraph', '개인적인 해석', '나는 이렇게 읽었다'),
  s('after', 'paragraph', '나에게 남은 것', ''),
  s('after', 'checklist', '앞으로 적용하고 싶은 내용', ''),
]

const tpl = (id: string, name: string, description: string, seeds: TemplateSeed[]): Template => ({
  id, name, description, seeds, builtIn: true, updatedAt: '',
})

export const BUILTIN_TEMPLATES: Template[] = [
  tpl('tpl-basic', '기본 가이드', '읽기 전 · 읽는 중 · 읽은 후의 기본 흐름', [
    ...BEFORE,
    s('during', 'quote', '인상 깊은 문장', '문장을 옮겨 적어 보세요'),
    s('during', 'thought', '문장에 대한 생각', '왜 이 문장에 멈췄을까'),
    s('during', 'paragraph', '새롭게 알게 된 지식', ''),
    s('during', 'question', '질문 및 의문', '책에게, 혹은 나에게 묻고 싶은 것'),
    s('during', 'insight', '디자인 또는 창작 아이디어', '내 작업에 가져오고 싶은 것'),
    ...AFTER,
  ]),
  tpl('tpl-fiction', '소설 · 문학', '인물, 장면, 서사, 감정, 해석', [
    ...BEFORE,
    s('during', 'paragraph', '인물', '마음이 가는 인물, 이해하기 어려운 인물'),
    s('during', 'quote', '장면', '오래 남는 장면과 문장'),
    s('during', 'paragraph', '서사', '이야기는 어떻게 흘러가는가'),
    s('during', 'thought', '감정', '읽는 동안 내 안에서 일어난 것'),
    s('during', 'question', '질문 및 의문', ''),
    s('after', 'paragraph', '해석', '이 이야기는 결국 무엇에 관한 것일까'),
    s('after', 'paragraph', '전체 감상', ''),
    s('after', 'paragraph', '나에게 남은 것', ''),
  ]),
  tpl('tpl-design', '디자인 · 예술', '기획 의도, 시각적 특징, 레이아웃, 색채, 레퍼런스, 응용', [
    ...BEFORE,
    s('during', 'paragraph', '기획 의도', '이 책/작업은 무엇을 하려 하는가'),
    s('during', 'insight', '시각적 특징', '눈에 먼저 들어오는 것'),
    s('during', 'paragraph', '레이아웃', '그리드, 여백, 위계, 판형'),
    s('during', 'paragraph', '색채', '주조색, 배색의 인상'),
    s('during', 'image', '레퍼런스', ''),
    s('during', 'quote', '인상 깊은 문장', ''),
    s('after', 'insight', '응용 아이디어', '내 작업에 어떻게 가져올 수 있을까'),
    s('after', 'paragraph', '전체 감상', ''),
    s('after', 'checklist', '앞으로 적용하고 싶은 내용', ''),
  ]),
  tpl('tpl-humanities', '인문 · 철학', '핵심 주장, 개념, 질문, 동의 및 반론', [
    ...BEFORE,
    s('during', 'paragraph', '핵심 주장', '저자가 말하려는 것'),
    s('during', 'table', '개념', ''),
    s('during', 'quote', '인상 깊은 문장', ''),
    s('during', 'question', '질문', '이해되지 않는 것, 더 묻고 싶은 것'),
    s('during', 'thought', '동의하는 점', ''),
    s('during', 'thought', '반론', '나는 여기서 다르게 생각한다'),
    s('after', 'paragraph', '개인적인 해석', ''),
    s('after', 'paragraph', '나에게 남은 것', ''),
  ]),
  tpl('tpl-practical', '실용 · 전문', '핵심 지식, 학습 내용, 실습, 활용 방법', [
    ...BEFORE,
    s('during', 'paragraph', '핵심 지식', ''),
    s('during', 'paragraph', '학습 내용', '장별로 정리해도 좋아요'),
    s('during', 'checklist', '실습', '직접 해 볼 것'),
    s('during', 'question', '질문 및 의문', ''),
    s('after', 'paragraph', '활용 방법', '어디에, 어떻게 쓸 것인가'),
    s('after', 'checklist', '앞으로 적용하고 싶은 내용', ''),
  ]),
  tpl('tpl-free', '자유형', '빈 노트에서 원하는 구조를 직접 구성', [
    s('during', 'paragraph', '', '자유롭게 적어 보세요. 아래 + 버튼으로 블록을 추가할 수 있어요.'),
  ]),
]

export const PHASES: { id: Phase; name: string; en: string }[] = [
  { id: 'before', name: '읽기 전', en: 'BEFORE' },
  { id: 'during', name: '읽는 중', en: 'READING' },
  { id: 'after', name: '읽은 후', en: 'AFTER' },
]

export const BLOCK_TYPES: { type: BlockType; name: string; icon: string }[] = [
  { type: 'paragraph', name: '문단', icon: 'text' },
  { type: 'heading', name: '제목', icon: 'heading' },
  { type: 'quote', name: '인용문', icon: 'quote' },
  { type: 'page', name: '페이지 번호', icon: 'bookmark' },
  { type: 'thought', name: '개인적인 생각', icon: 'cloud' },
  { type: 'insight', name: '디자인 인사이트', icon: 'bulb' },
  { type: 'question', name: '질문', icon: 'question' },
  { type: 'checklist', name: '체크리스트', icon: 'check' },
  { type: 'table', name: '표', icon: 'table' },
  { type: 'image', name: '이미지', icon: 'image' },
  { type: 'link', name: '참고 링크', icon: 'link' },
  { type: 'sticker', name: '스티커', icon: 'face' },
  { type: 'divider', name: '구분선', icon: 'minus' },
]
export const BLOCK_NAME: Record<string, string> = Object.fromEntries(BLOCK_TYPES.map((b) => [b.type, b.name]))
