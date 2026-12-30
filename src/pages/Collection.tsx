import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CharImg, Icon, Modal } from '../components/ui'
import { REWARD } from '../config/rewards'
import { CATEGORIES, CHARACTERS } from '../data/characters'
import { discoverCharacter, stampBalance } from '../lib/rewards'
import { toast, useStore } from '../lib/store'
import { alive, fmtDate } from '../lib/util'
import type { Character } from '../types'

export default function Collection() {
  const collections = useStore((s) => s.db.collections)
  const rewards = useStore((s) => s.db.rewards)
  const foundAt = useMemo(() => Object.fromEntries(alive(collections).map((c) => [c.characterId, c.discoveredAt])), [collections])
  const stamps = stampBalance(rewards)
  const foundCount = CHARACTERS.filter((c) => foundAt[c.id]).length
  const complete = foundCount >= CHARACTERS.length
  const [open, setOpen] = useState<Character | null>(null)
  const [revealed, setRevealed] = useState<Character | null>(null)

  const discover = () => {
    const r = discoverCharacter()
    if (r.ok) setRevealed(r.character)
    else toast(r.reason === 'complete' ? '모든 친구를 이미 만났어요' : '스탬프가 조금 모자라요')
  }

  return (
    <div>
      <div className="page-head">
        <div className="grow">
          <h1 className="page-title">캐릭터 도감</h1>
          <p className="page-sub">책을 읽으면 편의점에 새 친구가 찾아와요</p>
        </div>
      </div>

      <div className="sheet pad dex-top">
        <div className="row wrap" style={{ gap: 26 }}>
          <div><div className="eyebrow">Found · 만난 친구</div><div className="big-num">{foundCount}<span style={{ fontSize: 16, fontWeight: 400 }}> / {CHARACTERS.length}</span></div></div>
          <div><div className="eyebrow">Stamps · 보유 스탬프</div><div className="big-num">{stamps}</div></div>
          <p className="small muted grow" style={{ minWidth: 200 }}>
            {complete ? '모든 친구를 만났어요. 더 이상 스탬프를 쓰지 않아도 돼요.' : `스탬프 ${REWARD.discoverCost}개로 아직 만나지 않은 친구 1명을 발견해요. 이미 만난 친구는 다시 나오지 않아요.`}
          </p>
        </div>
        <button className="btn primary lg" onClick={discover} disabled={complete || stamps < REWARD.discoverCost}>
          <Icon name="stamp" />{complete ? '도감 완성' : `새 친구 발견하기 · ${REWARD.discoverCost}개`}
        </button>
      </div>

      {CATEGORIES.map((cat) => {
        const list = CHARACTERS.filter((c) => c.category === cat.id)
        return (
          <section key={cat.id} className="dex-cat">
            <div className="dex-cat-head">
              <h2 style={{ background: cat.color }}>{cat.name}</h2>
              <span className="eyebrow">{cat.en} · {list.filter((c) => foundAt[c.id]).length}/{list.length}</span>
            </div>
            <div className="dex-grid">
              {list.map((c) => {
                const got = !!foundAt[c.id]
                return (
                  <button key={c.id} className={'dex-cell' + (got ? '' : ' locked')} onClick={() => got && setOpen(c)} aria-label={got ? c.name : '아직 만나지 않은 친구'} disabled={!got}>
                    <span className="no">No.{String(c.no).padStart(2, '0')}</span>
                    <CharImg id={c.image} />
                    <b>{got ? c.name : '？？？'}</b>
                    <span>{got ? c.personality : '아직 만나지 않았어요'}</span>
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}

      {open && (
        <Modal title={`No.${String(open.no).padStart(2, '0')} ${open.name}`} onClose={() => setOpen(null)}>
          <div className="profile">
            <div className="profile-pic checker yellow"><CharImg id={open.image} alt={open.name} /></div>
            <div className="stack" style={{ gap: 12 }}>
              <p className="hand" style={{ fontSize: 20 }}>“{open.intro}”</p>
              <dl>
                <dt>분류</dt><dd>{CATEGORIES.find((c) => c.id === open.category)?.name}</dd>
                <dt>성격</dt><dd>{open.personality}</dd>
                <dt>취미</dt><dd>{open.hobby}</dd>
                <dt>만난 날</dt><dd className="mono">{fmtDate(foundAt[open.id])}</dd>
              </dl>
            </div>
          </div>
        </Modal>
      )}

      {revealed && (
        <Modal
          title="새 친구를 만났어요" onClose={() => setRevealed(null)}
          footer={<><button className="btn" onClick={() => { setOpen(revealed); setRevealed(null) }}>소개 보기</button><Link className="btn primary" to="/">편의점에서 만나기</Link></>}
        >
          <div className="reveal">
            <CharImg id={revealed.image} alt={revealed.name} />
            <div className="page-title" style={{ marginTop: 6 }}>{revealed.name}</div>
            <p className="hand" style={{ fontSize: 19 }}>“{revealed.lines.hi}”</p>
          </div>
        </Modal>
      )}
    </div>
  )
}
