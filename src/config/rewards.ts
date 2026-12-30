/**
 * 보상 수치 설정. 이 파일의 숫자만 바꾸면 전체 보상 밸런스가 조절된다.
 */
export const REWARD = {
  /** 새로운 책 읽기 시작 */
  start: 1,
  /** 독서 세션 완료 */
  session: 2,
  /** 독서노트 작성 (책 한 권당 1회) */
  note: 3,
  /** 책 완독 (책 한 권당 1회) */
  finish: 5,
  /** 캐릭터 1종 발견에 필요한 스탬프 */
  discoverCost: 5,

  // ── 형식적인 반복 방지 장치 ──
  /** 세션 보상을 받기 위한 최소 독서 시간(초) */
  minSessionSeconds: 5 * 60,
  /** 하루에 보상되는 세션 수 */
  maxRewardedSessionsPerDay: 3,
  /** 하루에 보상되는 '읽기 시작' 수 */
  maxStartRewardsPerDay: 3,
  /** 노트 보상을 받기 위한 최소 기록 분량(글자). 분량에 따른 차등은 없다 */
  minNoteChars: 30,

  /** 처음부터 함께하는 캐릭터 */
  starterCharacter: 'onigiri',
  /** 샘플 데이터를 불러올 때 한 번만 지급되는 체험용 스탬프 */
  sampleStamps: 10,
} as const

export const REWARD_LABEL: Record<string, string> = {
  start: '새로운 책 읽기 시작',
  session: '독서 세션 완료',
  note: '독서노트 작성',
  finish: '책 완독',
  discover: '캐릭터 발견',
  sample: '샘플 체험 스탬프',
}
