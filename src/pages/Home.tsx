import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StoreScene from '../components/StoreScene'
import { Cover, Icon, Progress, progressOf } from '../components/ui'
import { REWARD } from '../config/rewards'
import { CHARACTERS, characterImage } from '../data/characters'
import { hasSample, loadSample } from '../data/sample'
import { sessionSeconds, storeSettings } from '../lib/actions'
import { discoveredIds, stampBalance } from '../lib/rewards'
import { useStore } from '../lib/store'
import { alive, fmtDate, fmtDuration, stripHtml } from '../lib/util'

export default function Home() {
  const nav = useNavigate()
  const db = useStore((s) => s.db)
  const books = useMemo(() => alive(db.books), [db.books])
  const found = useMemo(() => discoveredIds(db.collections), [db.collections])
  const stamps = stampBalance(db.rewards)
  const settings = storeSettings(db.storeSettings)

  const current = useMemo(
    () => books.filter((b) => b.status === 'reading').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0],
    [books],
  )
  const recent = useMemo(
    () => alive(db.blocks)
      .filter((b) => stripHtml(b.html).length > 0 && db.books[b.bookId] && !db.books[b.bookId].deleted)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4),
    [db.blocks, db.books],
  )
  const allFound = found.size >= CHARACTERS.length
  const canDiscover = stamps >= REWARD.discoverCost && !allFound

  return (
    <div>
      <div className="store-frame">
        <div className="store-scroll">
          <StoreScene
            found={found} placements={settings.placements} storeName={settings.storeName || 'BOOK MART'} stamps={stamps}
            book={current} onBook={() => nav(current ? `/books/${current.id}` : '/books')}
          />
        </div>
      </div>
      <p className="store-hint">친구들을 눌러 보세요 · 지금 {found.size}명이 가게를 지키는 중</p>

      <div className="home-grid">
        <section className="sheet pad">
          <i className="tape left" />
          <div className="eyebrow" style={{ marginBottom: 10 }}>Now reading · 지금 읽는 책</div>
          {current ? (
            <div className="now">
              <Link to={`/books/${current.id}`} style={{ width: 92, flex: 'none', fontSize: 11 }}><Cover book={current} /></Link>
              <div className="grow stack" style={{ gap: 8 }}>
                <div>
                  <h3><Link to={`/books/${current.id}`} style={{ textDecoration: 'none' }}>{current.title}</Link></h3>
                  <div className="muted small">{current.author}</div>
                </div>
                <div>
                  <Progress value={progressOf(current)} />
                  <div className="row small mono muted" style={{ justifyContent: 'space-between', marginTop: 3 }}>
                    <span>p.{current.currentPage}{current.totalPages ? ` / ${current.totalPages}` : ''}</span>
                    <span>{fmtDuration(sessionSeconds(current.id, db.sessions))}</span>
                  </div>
                </div>
                <div className="row wrap">
                  <Link className="btn primary" to={`/session?book=${current.id}`}><Icon name="play" />독서 시작</Link>
                  <Link className="btn" to={`/books/${current.id}`}><Icon name="pencil" />노트 쓰기</Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="stack" style={{ gap: 12 }}>
              <p className="hand" style={{ fontSize: 20 }}>{books.length ? '읽는 중인 책이 없어요. 천천히 골라 봐요.' : '책장이 비어 있어요. 첫 책을 들여놓을까요?'}</p>
              <div className="row wrap">
                <Link className="btn primary" to={books.length ? '/session' : '/books?add=1'}><Icon name={books.length ? 'play' : 'plus'} />{books.length ? '독서 시작' : '첫 책 등록하기'}</Link>
                {books.length > 0 && <Link className="btn" to="/books">책장 보기</Link>}
                {!books.length && !hasSample() && <button className="btn" onClick={loadSample}>샘플로 둘러보기</button>}
              </div>
            </div>
          )}
        </section>

        <section className="sheet pad">
          <i className="tape pink" />
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div className="eyebrow">Stamp card · 보유 스탬프</div>
            <div className="big-num">{stamps}</div>
          </div>
          <div className="stamp-row" aria-hidden="true">
            {Array.from({ length: REWARD.discoverCost }, (_, i) => (
              <div key={i} className={'stamp-dot' + (i < stamps ? ' on' : '')}><img src={characterImage('onigiri')} alt="" /></div>
            ))}
          </div>
          {allFound ? (
            <p className="hand">모든 친구를 만났어요. 스탬프는 기념으로 모아 둘게요.</p>
          ) : canDiscover ? (
            <Link className="btn mint" to="/collection" style={{ width: '100%' }}><Icon name="face" />새 친구 발견하러 가기</Link>
          ) : (
            <p className="small muted">스탬프 {REWARD.discoverCost}개로 새 친구 1명을 발견해요. 앞으로 {REWARD.discoverCost - stamps}개.</p>
          )}
        </section>

        <section className="sheet pad">
          <i className="tape yellow" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="eyebrow">Recent notes · 최근 독서 기록</div>
            <Link to="/notes" className="small">모두 보기</Link>
          </div>
          {recent.length ? (
            <div className="memo-list">
              {recent.map((b) => (
                <Link key={b.id} to={`/books/${b.bookId}`} className="memo">
                  <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                    <b className="ellipsis small">{db.books[b.bookId].title}{b.label ? ` · ${b.label}` : ''}</b>
                    <span className="when">{fmtDate(b.updatedAt)}</span>
                  </div>
                  <p>{stripHtml(b.html)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="hand" style={{ marginTop: 12 }}>아직 남긴 기록이 없어요.</p>
          )}
        </section>
      </div>
    </div>
  )
}
