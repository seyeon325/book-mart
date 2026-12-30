import { blankBlock, blankBook, deleteBook, noteIdOf } from '../lib/actions'
import { checkBookRewards, grantSampleStamps } from '../lib/rewards'
import { db, toast, useStore } from '../lib/store'
import { alive, dayKey, uid } from '../lib/util'
import type { BlockType, Book, Phase } from '../types'

/**
 * 둘러보기용 샘플 데이터. 책 id 가 'sample-' 로 시작하므로 언제든 한 번에 지울 수 있다.
 * (책 정보와 기록 내용은 화면 확인을 위해 지어낸 예시다)
 */
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d }

type B = [Phase, BlockType, string, string, string?]

const SAMPLES: { book: Partial<Book> & { id: string; title: string }; blocks: B[]; sessions: [number, number, number][] }[] = [
  {
    book: {
      id: 'sample-1', title: '여백의 쓸모', author: '한서우', publisher: '종이섬', publishedDate: '2023-04-12', isbn: '9790000000011',
      genre: '디자인', totalPages: 264, currentPage: 264, status: 'done', rating: 5, tags: ['레이아웃', '편집디자인'],
      templateId: 'tpl-design', startedAt: dayKey(daysAgo(24)), finishedAt: dayKey(daysAgo(6)),
      oneLine: '비워 두는 것도 디자인이라는 걸 다시 배웠다.', bestQuote: '여백은 남은 자리가 아니라 남겨 둔 자리다.',
    },
    blocks: [
      ['before', 'paragraph', '책을 선택한 이유', '<p>요즘 작업물이 자꾸 빽빽해져서, 덜어내는 방법을 배우고 싶었다.</p>'],
      ['before', 'paragraph', '읽기 전 기대하는 점', '<p>여백을 <mark data-color="#F5DD99" style="background-color: #F5DD99; color: inherit">감각이 아니라 원리로</mark> 설명해 주는 책이길.</p>'],
      ['during', 'paragraph', '기획 의도', '<p>여백을 "남는 공간"이 아닌 <strong>정보의 일부</strong>로 다루자는 제안.</p>'],
      ['during', 'quote', '인상 깊은 문장', '<p>여백은 남은 자리가 아니라 남겨 둔 자리다.</p>', '47'],
      ['during', 'insight', '시각적 특징', '<p>본문 폭을 판면의 60%만 쓰고, 나머지는 주석과 도판에게 내어 준다.</p>'],
      ['during', 'paragraph', '레이아웃', '<ul><li><p>12단 그리드, 바깥 여백이 안쪽보다 넓음</p></li><li><p>장 제목은 항상 왼쪽 페이지 하단</p></li></ul>'],
      ['during', 'question', '질문', '<p>화면에서는 스크롤 때문에 "판면"이 없는데, 여백의 기준을 어디에 둬야 할까?</p>'],
      ['after', 'insight', '응용 아이디어', '<p>포트폴리오 케이스 스터디 페이지의 본문 폭을 줄이고 캡션 영역을 따로 만들기.</p>'],
      ['after', 'paragraph', '전체 감상', '<p>읽고 나니 내 작업의 문제는 요소가 많은 게 아니라 <em>숨 쉴 자리</em>가 없었던 것.</p>'],
    ],
    sessions: [[22, 40, 58], [17, 55, 140], [9, 35, 210], [6, 48, 264]],
  },
  {
    book: {
      id: 'sample-2', title: '밤의 편의점에서', author: '도해린', publisher: '달빛서가', publishedDate: '2024-10-02', isbn: '9790000000028',
      genre: '소설', totalPages: 312, currentPage: 128, status: 'reading', rating: 0, tags: ['장편', '밤'],
      templateId: 'tpl-fiction', startedAt: dayKey(daysAgo(5)),
    },
    blocks: [
      ['before', 'paragraph', '책을 선택한 이유', '<p>제목 때문에. 편의점의 새벽 공기를 좋아한다.</p>'],
      ['during', 'paragraph', '인물', '<p><strong>유경</strong> — 야간 알바 3년 차. 손님의 구매 목록으로 사람을 기억한다.</p>'],
      ['during', 'quote', '장면', '<p>새벽 세 시의 형광등은 누구에게도 이유를 묻지 않았다.</p>', '83'],
      ['during', 'thought', '감정', '<p>쓸쓸한데 이상하게 안심이 된다. 불 켜진 곳이 하나라도 있다는 것.</p>'],
    ],
    sessions: [[5, 30, 40], [3, 45, 96], [1, 25, 128]],
  },
  {
    book: {
      id: 'sample-3', title: '질문하는 기술', author: '윤이담', publisher: '사이책방', publishedDate: '2022-09-20', isbn: '9790000000035',
      genre: '인문', totalPages: 228, currentPage: 60, status: 'paused', rating: 0, tags: ['철학'],
      templateId: 'tpl-humanities', startedAt: dayKey(daysAgo(40)),
    },
    blocks: [
      ['during', 'paragraph', '핵심 주장', '<p>좋은 답보다 좋은 질문이 생각의 방향을 정한다.</p>'],
      ['during', 'question', '질문', '<p>질문이 "좋다"는 건 누가 판단하는가?</p>'],
    ],
    sessions: [[38, 35, 60]],
  },
  {
    book: {
      id: 'sample-4', title: '색의 온도', author: '문가을', publisher: '오후세시', publishedDate: '2021-11-05', isbn: '9790000000042',
      genre: '예술', totalPages: 196, status: 'want', tags: ['색채'], templateId: 'tpl-design',
    },
    blocks: [],
    sessions: [],
  },
]

export const hasSample = () => alive(db().books).some((b) => b.id.startsWith('sample-'))

export function loadSample() {
  const st = useStore.getState()
  for (const s of SAMPLES) {
    const id = s.book.id
    st.put('books', { ...blankBook(), createdAt: daysAgo(30).toISOString(), ...s.book })
    st.put('notes', { id: noteIdOf(id), bookId: id, templateId: s.book.templateId ?? 'tpl-basic', createdAt: daysAgo(30).toISOString() })
    st.putMany('blocks', s.blocks.map(([phase, type, label, html, page], i) => ({
      ...blankBlock(id, phase, type, i, label), id: `${id}-b${i}`, html, page: page ?? '',
    })))
    st.putMany('sessions', s.sessions.map(([ago, minutes, toPage], i) => {
      const end = daysAgo(ago)
      return {
        id: `${id}-s${i}`, bookId: id, startedAt: new Date(+end - minutes * 60000).toISOString(), endedAt: end.toISOString(),
        seconds: minutes * 60, fromPage: 0, toPage, manual: false,
      }
    }))
    void uid
  }
  grantSampleStamps()
  SAMPLES.forEach((s) => checkBookRewards(s.book.id))
  toast('샘플 책 4권을 책장에 넣었어요')
}

export function removeSample() {
  alive(db().books).filter((b) => b.id.startsWith('sample-')).forEach((b) => deleteBook(b.id))
  toast('샘플 데이터를 지웠어요')
}
