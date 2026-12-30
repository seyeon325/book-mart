import { useMemo, useRef, useState } from 'react'
import { Icon, Modal } from '../components/ui'
import { REWARD } from '../config/rewards'
import { hasSample, loadSample, removeSample } from '../data/sample'
import { patchStoreSettings, patchUserSettings, storeSettings, userSettings } from '../lib/actions'
import { exportJson, importJson, resetAll } from '../lib/exportImport'
import { stampBalance, totalEarned } from '../lib/rewards'
import { toast, useStore } from '../lib/store'
import { isCloud } from '../lib/supabase'
import { signIn, signOut, signUp, syncNow, useAuth } from '../lib/sync'
import { alive, fmtDateTime } from '../lib/util'

function Account() {
  const { user, sync, lastSyncedAt, error } = useAuth()
  const pending = useStore((s) => Object.keys(s.dirty).length)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try { await fn() } catch (e: any) { toast(e?.message ?? '요청을 처리하지 못했어요', 'error') } finally { setBusy(false) }
  }
  if (!isCloud)
    return (
      <div className="stack" style={{ gap: 8 }}>
        <span className="tag paused">로컬 저장 모드</span>
        <p className="small muted">지금은 이 브라우저에만 저장돼요. 여러 기기에서 함께 쓰려면 README의 Supabase 설정을 따라 <span className="mono">.env.local</span>에 프로젝트 주소와 anon 키를 넣어 주세요.</p>
      </div>
    )
  if (user)
    return (
      <div className="stack" style={{ gap: 10 }}>
        <div className="row wrap"><span className="tag done">로그인됨</span><b className="ellipsis">{user.email}</b></div>
        <p className="small muted">
          {sync === 'syncing' ? '동기화 중…' : sync === 'offline' ? `오프라인이에요. 다시 연결되면 ${pending}건을 올릴게요.` : sync === 'error' ? `동기화 오류: ${error}` : `마지막 동기화 ${fmtDateTime(lastSyncedAt ?? undefined) || '—'}${pending ? ` · 대기 ${pending}건` : ''}`}
        </p>
        <div className="row wrap">
          <button className="btn sm" onClick={() => run(syncNow)} disabled={busy}><Icon name="cloudSync" />지금 동기화</button>
          <button className="btn sm ghost" onClick={() => run(signOut)} disabled={busy}>로그아웃</button>
        </div>
      </div>
    )
  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="small muted">로그인하면 PC · 모바일 · 태블릿에서 같은 기록을 볼 수 있어요. 이 기기에 쌓인 기록은 로그인한 계정으로 올라가요.</p>
      <label className="field"><span>이메일</span><input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field"><span>비밀번호</span><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <div className="row wrap">
        <button className="btn primary" disabled={busy || !email || !pw} onClick={() => run(() => signIn(email, pw))}>로그인</button>
        <button className="btn" disabled={busy || !email || pw.length < 6} onClick={() => run(() => signUp(email, pw))}>새 계정 만들기</button>
      </div>
    </div>
  )
}

export default function Settings() {
  const db = useStore((s) => s.db)
  const store = storeSettings(db.storeSettings)
  const user = userSettings(db.userSettings)
  const file = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<File | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const txs = useMemo(() => alive(db.rewards).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [db.rewards])
  const templates = useMemo(() => alive(db.templates), [db.templates])
  const sample = hasSample()

  const doImport = async () => {
    if (!pendingImport) return
    try { await importJson(pendingImport); toast('백업을 불러왔어요') } catch (e: any) { toast(e?.message ?? '파일을 읽지 못했어요', 'error') }
    setPendingImport(null)
  }

  return (
    <div>
      <div className="page-head"><div className="grow"><h1 className="page-title">설정 · 데이터</h1><p className="page-sub">가게 이름부터 백업까지</p></div></div>
      <div className="settings">
        <section className="sheet pad stack">
          <div className="section-title">나의 편의점</div>
          <label className="field"><span>간판 이름</span><input className="input" maxLength={16} value={store.storeName} onChange={(e) => patchStoreSettings({ storeName: e.target.value })} placeholder="BOOK MART" /></label>
          <label className="field"><span>점주 이름 (선택)</span><input className="input" maxLength={20} value={user.nickname} onChange={(e) => patchUserSettings({ nickname: e.target.value })} /></label>
        </section>

        <section className="sheet pad stack">
          <div className="section-title">계정 · 동기화</div>
          <Account />
        </section>

        <section className="sheet pad stack">
          <div className="section-title">데이터 관리</div>
          <p className="small muted">기록은 입력하는 즉시 자동으로 저장돼요. 백업 파일에는 책 · 노트 · 세션 · 스탬프 · 이미지가 모두 담겨요.</p>
          <div className="row wrap">
            <button className="btn" onClick={() => exportJson().then(() => toast('백업 파일을 내려받았어요'))}><Icon name="download" />JSON 내보내기</button>
            <button className="btn" onClick={() => file.current?.click()}><Icon name="upload" />JSON 가져오기</button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { setPendingImport(e.target.files?.[0] ?? null); e.target.value = '' }} />
          </div>
          <hr className="dash" style={{ margin: 0 }} />
          <div className="row wrap">
            {sample
              ? <button className="btn sm" onClick={removeSample}>샘플 데이터 지우기</button>
              : <button className="btn sm" onClick={loadSample}>샘플 데이터 불러오기</button>}
            <button className="btn sm danger" onClick={() => setConfirmReset(true)}><Icon name="trash" />모든 기록 지우기</button>
          </div>
        </section>

        <section className="sheet pad stack">
          <div className="section-title">나의 템플릿</div>
          {templates.length ? templates.map((t) => (
            <div key={t.id} className="row">
              <b className="grow ellipsis">{t.name}</b>
              <span className="mono small muted">{t.seeds.length}개 항목</span>
              <button className="btn sm ghost icon" aria-label={`${t.name} 템플릿 삭제`} onClick={() => { useStore.getState().remove('templates', t.id); toast('템플릿을 지웠어요') }}><Icon name="trash" /></button>
            </div>
          )) : <p className="small muted">독서노트에서 ‘지금 구성을 템플릿으로 저장’을 누르면 여기에 모여요.</p>}
        </section>

        <section className="sheet pad">
          <div className="section-title" style={{ marginBottom: 10 }}>스탬프 규칙</div>
          <div className="rule"><span>새로운 책 읽기 시작</span><b className="mono">+{REWARD.start}</b></div>
          <div className="rule"><span>독서 세션 완료 ({REWARD.minSessionSeconds / 60}분 이상, 하루 {REWARD.maxRewardedSessionsPerDay}회)</span><b className="mono">+{REWARD.session}</b></div>
          <div className="rule"><span>독서노트 작성 (책마다 한 번)</span><b className="mono">+{REWARD.note}</b></div>
          <div className="rule"><span>책 완독 (책마다 한 번)</span><b className="mono">+{REWARD.finish}</b></div>
          <div className="rule"><span>새 캐릭터 발견</span><b className="mono">−{REWARD.discoverCost}</b></div>
          <hr className="dash" />
          <p className="small muted">같은 기록을 여러 번 고쳐도 스탬프는 한 번만 받아요. 글의 길이로 차등을 두지 않고, 유효기간이나 벌점도 없어요. 완독 스탬프는 읽기 시작한 뒤 세션이나 노트를 남긴 책에 찍혀요.</p>
        </section>

        <section className="sheet pad">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <div className="section-title">스탬프 내역</div>
            <span className="mono small">보유 {stampBalance(db.rewards)} · 누적 {totalEarned(db.rewards)}</span>
          </div>
          <div style={{ maxHeight: 320, overflow: 'auto' }}>
            {txs.length ? txs.map((t) => (
              <div key={t.id} className="tx">
                <span className="ellipsis">{t.label}</span>
                <span className={'amt ' + t.kind}>{t.kind === 'earn' ? '+' : '−'}{t.amount}</span>
                <span className="mono small muted">{fmtDateTime(t.createdAt)}</span>
              </div>
            )) : <p className="small muted">아직 내역이 없어요.</p>}
          </div>
        </section>
      </div>

      {pendingImport && (
        <Modal title="백업을 불러올까요?" onClose={() => setPendingImport(null)} footer={<><button className="btn ghost" onClick={() => setPendingImport(null)}>취소</button><button className="btn primary" onClick={doImport}>불러오기</button></>}>
          <p><b>{pendingImport.name}</b>의 내용으로 지금 기록을 <b>모두 바꿔요.</b> 현재 기록을 남기고 싶다면 먼저 내보내기를 해 두세요.</p>
        </Modal>
      )}
      {confirmReset && (
        <Modal title="모든 기록을 지울까요?" onClose={() => setConfirmReset(false)} footer={<><button className="btn ghost" onClick={() => setConfirmReset(false)}>취소</button><button className="btn danger" onClick={async () => { await resetAll(); setConfirmReset(false); toast('모든 기록을 지웠어요') }}><Icon name="trash" />모두 지우기</button></>}>
          <p>책, 독서노트, 세션, 스탬프, 만난 친구가 모두 지워지고 되돌릴 수 없어요. 로그인 상태라면 다른 기기에서도 지워져요.</p>
        </Modal>
      )}
    </div>
  )
}
