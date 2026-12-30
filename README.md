# BOOK MART — 나만의 독서 편의점

책 한 권마다 깊이 있는 독서노트를 남기고, 읽은 만큼 음식 캐릭터가 편의점에 모이는 개인 독서 아카이브입니다.
React + TypeScript + Vite 로 만들었고, Supabase 없이도 브라우저 저장만으로 바로 쓸 수 있습니다.

## 빠른 시작

```bash
npm install
npm run dev        # http://localhost:5173
```

처음 열면 **로컬 저장 모드**입니다. 홈이나 책장에서 "샘플로 둘러보기"를 누르면 예시 책 4권이 들어옵니다
(설정 → 데이터 관리에서 언제든 지울 수 있어요).

```bash
npm run build      # 타입 검사 + dist/ 생성
npm run preview    # 빌드 결과 확인
```

## 주요 기능

| 메뉴 | 내용 |
| --- | --- |
| 나의 편의점 | 편의점 일러스트, 발견한 캐릭터(클릭하면 인사·독서·휴식), 지금 읽는 책, 스탬프 카드, 최근 기록 |
| 나의 책장 | 책 등록·수정·삭제, 제목/ISBN 검색(실패 시 직접 입력), 표지 업로드, 책장형/리스트형, 검색·정렬·필터 |
| 책 상세 | 진행률, 상태, 별점, 독서노트 에디터, 세션 기록, 완독 영수증 |
| 독서 기록 | 책별 노트 모아 보기, 문장 모음, 기록 검색 |
| 캐릭터 도감 | 20종, 카테고리별, 미발견은 실루엣, 스탬프 5개로 1종 발견 |
| 독서 결산 | 월별·연간 결산과 완독 영수증, PNG 이미지 저장 |
| 독서 세션 | 타이머(목표 시간 없음)와 나란히 놓인 "읽는 중" 기록, 일시 정지, 종료 후 페이지 입력, 시간 없이 기록. 다른 화면으로 가도 상단에 시계가 남아요 |

### 독서노트 에디터

- 읽기 전 / 읽는 중 / 읽은 후 세 구역에 블록을 쌓는 방식입니다. 모든 항목은 선택이고, 추가·삭제·순서 변경이 자유롭습니다.
- 블록 13종: 제목, 문단, 인용문, 페이지 번호, 이미지, 개인적인 생각, 디자인 인사이트, 질문, 체크리스트, 표, 참고 링크, 구분선, 스티커
- 글자 서식: 굵게, 기울임, 밑줄, 글자색, 형광펜, 목록
- 템플릿 6종(기본 가이드, 소설·문학, 디자인·예술, 인문·철학, 실용·전문, 자유형) + 지금 구성을 **나만의 템플릿**으로 저장
- 입력 즉시 자동 저장됩니다. 탭을 닫거나 새로고침해도 작성 중인 내용이 남습니다.

### 스탬프 규칙

| 활동 | 스탬프 |
| --- | --- |
| 새로운 책 읽기 시작 | +1 |
| 독서 세션 완료 (5분 이상, 하루 3회까지) | +2 |
| 독서노트 작성 (책마다 1회, 30자 이상) | +3 |
| 책 완독 (책마다 1회, 읽기 시작 후 세션이나 노트가 있는 책) | +5 |
| 캐릭터 1종 발견 | −5 |

- 거래 id 가 곧 보상 대상입니다(예: `earn:note:<책 id>`). 같은 기록을 여러 번 고쳐도, 여러 기기에서 동시에 조건을 채워도 한 번만 지급됩니다.
- 글자 수 차등, 출석·연속 보상, 유효기간, 페널티는 없습니다. 모든 캐릭터를 만나면 더 이상 소비되지 않습니다.
- 수치는 [`src/config/rewards.ts`](src/config/rewards.ts) 한 곳에서 조절합니다.

## 라이브러리 선택 이유

| 라이브러리 | 이유 |
| --- | --- |
| **Tiptap v2** (ProseMirror) | 굵게·색상·형광펜·목록을 안정적으로 지원하고, 블록마다 가벼운 편집기를 하나씩 둘 수 있어 "블록 = DB 한 행" 구조와 잘 맞습니다. |
| **zustand** | 로컬 우선 저장소(메모리 → localStorage → Supabase)를 보일러플레이트 없이 구성할 수 있습니다. |
| **react-router (HashRouter)** | GitHub Pages 는 SPA 경로 새로고침을 지원하지 않아, 404 우회 없이 동작하는 해시 라우팅을 씁니다. |
| **idb-keyval** | 이미지 Blob 을 localStorage(5MB 제한) 대신 IndexedDB 에 보관합니다. |
| **html2canvas** | 영수증을 PNG 로 저장합니다. 페이지에 이미 로드된 웹폰트를 그대로 쓰므로 한글 폰트를 따로 내장할 필요가 없습니다. |
| **@supabase/supabase-js** | 인증, Postgres(RLS), Storage. |

## 폴더 구조

```
src/
  assets/characters/   캐릭터 이미지 (파일 하나 = 캐릭터 하나)
  assets/stickers/     노트용 데코 스티커
  config/rewards.ts    보상 수치
  data/                characters.ts(캐릭터 데이터) · templates.ts · storeSlots.ts(편의점 자리) · sample.ts
  lib/                 store(저장) · actions · rewards · sync(Supabase) · assets(이미지) · bookSearch · timer
  components/          StoreScene(편의점 일러스트) · NoteEditor · Receipt · BookForm · ui
  pages/               Home · Bookshelf · BookDetail · Notes · Collection · Report · Session · Settings
  styles/              tokens.css(디자인 토큰) · global.css
scripts/gen-characters.mjs   캐릭터·스티커 SVG 생성 스크립트
supabase/schema.sql          테이블 · RLS · Storage 정책
```

### 캐릭터 에셋 교체·추가

캐릭터의 **데이터**(`src/data/characters.ts`)와 **이미지**(`src/assets/characters/<id>.svg`)는 분리되어 있습니다.

- 그림 교체: 같은 파일명으로 `.svg` / `.png` / `.webp` 를 넣으면 됩니다. (권장 비율 120×110, 발이 아래쪽 8% 지점)
- 캐릭터 추가: `characters.ts` 에 한 줄 추가 → 같은 id 의 이미지 추가 → 필요하면 `storeSlots.ts` 에 자리 추가
- 기본 그림을 다시 만들려면 `npm run gen:characters`. 조형 규칙(균일한 외곽선, 동그란 손발, 점 눈과 미소)이 스크립트 상단에 정리되어 있습니다.

## Supabase 설정 (여러 기기 동기화)

1. [supabase.com](https://supabase.com) 에서 프로젝트를 만듭니다.
2. **SQL Editor** 에 [`supabase/schema.sql`](supabase/schema.sql) 전체를 붙여 넣고 실행합니다.
   테이블 9개(books, reading_notes, reading_blocks, reading_sessions, templates, user_collections, reward_transactions, store_settings, user_settings)와
   Row Level Security 정책, 비공개 이미지 버킷 `bookmart-images` 가 만들어집니다.
3. **Authentication → Providers → Email** 이 켜져 있는지 확인합니다. (혼자 쓴다면 "Confirm email"을 꺼 두면 가입 직후 바로 로그인됩니다.)
4. **Project Settings → API** 에서 `Project URL` 과 `anon public` 키를 복사합니다.
5. `.env.example` 을 `.env.local` 로 복사해 값을 넣고 개발 서버를 다시 시작합니다.

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

6. 앱의 **설정 → 계정 · 동기화** 에서 계정을 만들고 로그인합니다. 그 기기에 쌓여 있던 로컬 기록이 계정으로 올라갑니다.

### 동기화 방식

- 로컬 우선: 모든 변경은 먼저 기기에 저장되고, 바뀐 행만 서버로 올라갑니다.
- 오프라인이거나 요청이 실패하면 대기열에 남았다가 다시 연결될 때 올라갑니다. 상단의 저장 표시에서 상태를 볼 수 있습니다.
- 충돌은 행 단위 "마지막에 쓴 쪽 우선"입니다. 삭제는 소프트 삭제로 전파됩니다.
- 캐릭터 목록(Characters)은 사용자 데이터가 아니라 앱에 포함된 정적 데이터라 서버 테이블이 없습니다.

### 보안

- 클라이언트에는 **anon 키만** 사용합니다. `service_role` 키는 어디에도 넣지 마세요.
- 모든 테이블과 Storage 에 RLS 가 걸려 있어 로그인한 본인의 행만 읽고 쓸 수 있습니다.
- `.env`, `.env.local` 은 `.gitignore` 에 들어 있어 저장소에 올라가지 않습니다. 사용자 데이터는 저장소가 아니라 브라우저와 Supabase 에만 있습니다.
- anon 키는 빌드 결과물에 포함되어 공개되는 값입니다. 그래서 RLS 가 반드시 켜져 있어야 합니다(스키마가 켜 줍니다).

## GitHub Pages 배포

1. 이 폴더를 GitHub 저장소로 올립니다 (기본 브랜치 `main`).
2. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다.
3. (동기화를 쓸 경우) **Settings → Secrets and variables → Actions** 에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 를 등록합니다. 등록하지 않으면 로컬 저장 모드로 배포됩니다.
4. `main` 에 push 하면 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 이 빌드해서 배포합니다.
5. Supabase **Authentication → URL Configuration → Site URL** 에 배포 주소(`https://<사용자>.github.io/<저장소>/`)를 넣습니다.

`vite.config.ts` 의 `base: './'` 와 해시 라우팅 덕분에 저장소 이름을 따로 설정하지 않아도 됩니다.

## 책 검색

Google Books → Open Library 순으로 찾습니다. Google Books 는 키 없이도 동작하지만 공용 한도가 자주 소진되어,
한국어 책을 안정적으로 찾으려면 `VITE_GOOGLE_BOOKS_KEY` 를 넣는 것을 권합니다(HTTP 리퍼러 제한 권장).
검색이 실패하거나 결과가 없어도 같은 창에서 바로 직접 입력할 수 있습니다.

## 데이터 백업

설정 → 데이터 관리에서 JSON 으로 내보내고 가져올 수 있습니다. 백업에는 책·노트·세션·스탬프·캐릭터와 이미지가 모두 들어갑니다.
가져오기는 현재 기록을 백업 내용으로 **교체**합니다.

## 2차 확장을 위한 자리

- 편의점 자유 꾸미기: `StoreSettings.placements`(캐릭터 → 자리)와 `storeSlots.ts` 가 이미 분리되어 있습니다.
- 소품·시즌 캐릭터: 캐릭터와 같은 방식(데이터 + 이미지 파일)으로 추가합니다.
- 캐릭터별 애니메이션: `StoreScene` 의 `sc-char` 상태 클래스(hi / read / rest)에 덧붙입니다.
- 고급 통계·결산 커스터마이징: `components/Receipt.tsx` 의 `summarize()` 가 기간별 집계를 담당합니다.
