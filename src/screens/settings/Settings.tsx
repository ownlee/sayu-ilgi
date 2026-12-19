/*
  설정 (/settings)
  - AI 사유 파트너 기본값
  - 기록이 어디에 있는지 알리고, 내보내기로 백업할 수 있게
  - 예전에 들어간 예시만 지우기 (내가 고친 것은 남김)
  - 모두 지우기 (되돌릴 수 없음 — 두 번 묻는다)
*/
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { Button, Toggle } from '../../design/components'
import { clearAll, countSamples, db, getSetting, removeSamples, setSetting } from '../../data/db'
import { useBooks, useEntries, useLinks, useQuotes } from '../../data/useData'
import { AI_ENABLED } from '../../app/features'
import './settings.css'

export default function Settings() {
  const navigate = useNavigate()
  const entries = useEntries()
  const quotes = useQuotes()
  const books = useBooks()
  const links = useLinks()

  const [aiDefault, setAiDefault] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState('')
  // 남아 있는 예시 수 (기록·문장·책이 바뀌면 다시 센다)
  const [samples, setSamples] = useState({ entries: 0, quotes: 0, books: 0 })
  const [confirmingSamples, setConfirmingSamples] = useState(false)
  useEffect(() => {
    void countSamples().then(setSamples)
  }, [entries, quotes, books])
  const sampleTotal = samples.entries + samples.quotes + samples.books
  const sampleText = [
    samples.entries && `기록 ${samples.entries}개`,
    samples.quotes && `문장 ${samples.quotes}개`,
    samples.books && `책 ${samples.books}권`,
  ]
    .filter(Boolean)
    .join(' · ')
  const eraseSamples = async () => {
    await removeSamples()
    setConfirmingSamples(false)
    setDone('예시를 지웠어요')
    window.setTimeout(() => setDone(''), 2400)
  }

  useEffect(() => {
    void getSetting('aiDefault', 'off').then((v) => setAiDefault(v === 'on'))
  }, [])

  const toggleAi = (next: boolean) => {
    setAiDefault(next)
    void setSetting('aiDefault', next ? 'on' : 'off')
  }

  /* 내보내기: 모든 기록을 파일 하나로 */
  const exportAll = async () => {
    const data = {
      앱: '사유일기',
      내보낸날: new Date().toISOString(),
      기록: await db.entries.toArray(),
      문장: await db.quotes.toArray(),
      책: await db.books.toArray(),
      주석: await db.notes.toArray(),
      연결: await db.links.toArray(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `사유일기-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setDone('내보냈어요')
    window.setTimeout(() => setDone(''), 2400)
  }

  const eraseAll = async () => {
    await clearAll()
    setConfirming(false)
    setDone('모두 지웠어요')
    window.setTimeout(() => setDone(''), 2400)
  }

  return (
    <main className="settings">
      <header className="settings__top">
        <button type="button" className="settings__back" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>
      <h1 className="settings__title serif">설정</h1>

      {AI_ENABLED && (
      <section className="settings__block">
        <h2 className="eyebrow">AI 사유 파트너</h2>
        <Toggle
          checked={aiDefault}
          onChange={toggleAi}
          label="쓰기를 시작할 때 켜 두기"
          description={aiDefault ? '쓰기 화면이 켜진 상태로 열려요' : '꺼짐 · 쓸 때마다 직접 켜요'}
        />
        <p className="settings__note">어느 쪽이든 쓰는 중에 언제나 켜고 끌 수 있어요.</p>
      </section>
      )}

      <section className="settings__block">
        <h2 className="eyebrow">친구</h2>
        <Link to="/friends" className="settings__row">
          친구와 나누기 <ChevronRight size={16} strokeWidth={1.5} />
        </Link>
        <p className="settings__note">고른 글만 친구에게 보여 주고 답글을 주고받아요. 로그인은 여기서만 해요.</p>
      </section>

      <section className="settings__block">
        <h2 className="eyebrow">내 기록</h2>
        <dl className="settings__counts">
          <div>
            <dt>기록</dt>
            <dd>{entries.length}</dd>
          </div>
          <div>
            <dt>문장</dt>
            <dd>{quotes.length}</dd>
          </div>
          <div>
            <dt>책</dt>
            <dd>{books.length}</dd>
          </div>
          <div>
            <dt>연결</dt>
            <dd>{links.length}</dd>
          </div>
        </dl>
        <p className="settings__note">
          기록은 이 기기 안에만 있어요. '친구 공개'로 나눈 글만 복사본이 친구에게 가요. 기기를 바꾸거나 앱을 지우면
          함께 사라지니, 가끔 내보내 두는 게 좋아요.
        </p>
        <Button variant="secondary" onClick={() => void exportAll()}>
          <Download size={16} strokeWidth={1.5} /> 파일로 내보내기
        </Button>
      </section>

      <section className="settings__block">
        <h2 className="eyebrow">정리</h2>
        {sampleTotal > 0 &&
          (confirmingSamples ? (
            <div className="settings__confirm">
              <p>예시 {sampleText}를 지워요. 내가 고치거나 생각을 덧붙인 예시, 내 문장이 담긴 책은 남아요.</p>
              <div className="settings__confirm-row">
                <Button variant="secondary" onClick={() => setConfirmingSamples(false)}>
                  그만두기
                </Button>
                <button type="button" className="settings__danger" onClick={() => void eraseSamples()}>
                  예시 지우기
                </button>
              </div>
            </div>
          ) : (
            <div className="settings__samples">
              <p className="settings__note">처음 켤 때 넣어 둔 예시가 남아 있어요 ({sampleText}).</p>
              <button type="button" className="text-btn" onClick={() => setConfirmingSamples(true)}>
                예시만 지우기
              </button>
            </div>
          ))}
        {confirming ? (
          <div className="settings__confirm">
            <p>기록·문장·책·연결이 모두 지워져요. 되돌릴 수 없어요.</p>
            <div className="settings__confirm-row">
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                그만두기
              </Button>
              <button type="button" className="settings__danger" onClick={() => void eraseAll()}>
                모두 지우기
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="text-btn settings__erase" onClick={() => setConfirming(true)}>
            모두 지우기
          </button>
        )}
      </section>

      {done && <p className="settings__done">{done}</p>}
    </main>
  )
}
