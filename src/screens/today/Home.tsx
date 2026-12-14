/*
  홈(오늘) 화면
  위→아래: 날짜 / 지금 떠오르는 생각 / 또는, 오늘의 질문 / 다시 만나는 생각
  한 줄 기록은 바로 저장된다 (혼자 쓰기).
*/
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronRight, RefreshCw, Settings } from 'lucide-react'
import { Card, Quote, ViewSwitch } from '../../design/components'
import { questionIndexForDate, questions } from '../../data/seed/questions'
import { saveEntry } from '../../data/db'
import { useLinksOf, useQuotes, useResurfaced, useMyQuestions } from '../../data/useData'
import { relativeDay } from '../../data/sample'
import type { WriteState } from '../write/start'
import { useNewAlertCount } from '../../sharing/api'
import './home.css'

export default function Home() {
  const newAlerts = useNewAlertCount() // 새 답글이 있으면 '나눔' 옆에 작은 점
  const navigate = useNavigate()
  const go = (state: WriteState) => navigate(state.kind === 'quote' ? '/quote/new' : '/write', { state })

  const myQuestions = useMyQuestions()
  const today = useMemo(() => new Date(), [])
  const dateLabel = today.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })

  /* 오늘의 질문 — 기본 질문에 내가 넣은 질문까지 섞어서 고른다 */
  const pool = useMemo(() => [...questions, ...myQuestions], [myQuestions])
  const [qIndex, setQIndex] = useState(() => questionIndexForDate(today))
  const question = pool[qIndex % pool.length]
  const nextQuestion = () => {
    for (let step = 1; step <= pool.length; step++) {
      const i = (qIndex + step) % pool.length
      if (pool[i].category !== question.category) return setQIndex(i)
    }
  }

  const [line, setLine] = useState('')
  const [saved, setSaved] = useState(false)
  const saveLine = async () => {
    const body = line.trim()
    if (!body) return
    await saveEntry({ kind: 'free', body, aiMode: 'solo', isDraft: false })
    setLine('')
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2400)
  }

  /* 다시 만나는 생각 */
  const past = useResurfaced()
  const quotes = useQuotes()
  const pastLinks = useLinksOf({ type: 'entry', id: past?.id ?? '' })
  const linkedQuote = quotes.find((q) => pastLinks.some((l) => l.other.type === 'quote' && l.other.id === q.id))

  return (
    <main className="home">
      <header className="home__top">
        <h1 className="home__date">{dateLabel}</h1>
        <span className="home__icons">
          <ViewSwitch current="me" dot={newAlerts > 0} />
          <Link to="/settings" className="home__lock" aria-label="설정">
            <Settings size={18} strokeWidth={1.5} />
          </Link>
        </span>
      </header>

      {/* 지금 떠오르는 생각 */}
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault()
          void saveLine()
        }}
      >
        <div className="paper paper--hanji">
          <textarea
            className="line__input"
            rows={5}
            placeholder="지금 떠오르는 생각"
            value={line}
            onChange={(e) => {
              setLine(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = `${Math.max(150, e.target.scrollHeight)}px`
            }}
            aria-label="한 줄 기록"
          />
        </div>
        <div className="line__foot">
          {saved ? <span className="line__saved">남겼어요 · 아카이브에 있어요</span> : <span>혼자 쓰기</span>}
          {line.trim() && (
            <button type="submit" className="text-btn text-btn--accent">
              남기기
            </button>
          )}
        </div>
      </form>

      {/* 또는, 오늘의 질문 */}
      <section className="block block--joined">
        <p className="eyebrow">또는, 오늘의 질문</p>
        <button
          type="button"
          className="question serif"
          onClick={() => go({ kind: 'question', ai: false, questionText: question.text })}
        >
          {question.text}
        </button>
        <div className="block__foot">
          <button
            type="button"
            className="text-btn text-btn--accent"
            onClick={() => go({ kind: 'question', ai: false, questionText: question.text })}
          >
            이 질문으로 쓰기 <ArrowRight size={14} strokeWidth={1.5} />
          </button>
          <button type="button" className="text-btn" onClick={nextQuestion} aria-label="다른 질문">
            <RefreshCw size={14} strokeWidth={1.5} /> 다른 질문
          </button>
        </div>
        <Link to="/questions" className="text-btn home__browse">
          주제별 질문 둘러보기 <ChevronRight size={14} strokeWidth={1.5} />
        </Link>
      </section>

      {/* 다시 만나는 생각 */}
      {past && (
        <section className="block">
          <h2 className="eyebrow">다시 만나는 생각</h2>
          <Card eyebrow={`${relativeDay(past.createdAt)}의 기록`}>
            <p className="memory-card__body">{past.body}</p>
            {linkedQuote && (
              <div className="memory-card__linked">
                <Quote source={linkedQuote.source}>{linkedQuote.text}</Quote>
              </div>
            )}
            <button
              type="button"
              className="text-btn text-btn--accent"
              onClick={() => go({ kind: 'free', ai: false, continueFrom: past.id })}
            >
              이 생각 이어 쓰기 <ArrowRight size={14} strokeWidth={1.5} />
            </button>
          </Card>
        </section>
      )}
    </main>
  )
}
