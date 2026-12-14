/*
  책 상세 (/library/:id)
  - 읽기 상태 바꾸기 (완독·잠시 멈춤은 그날 날짜가 남아 달력에도 올라감)
  - 책등 색 고르기: 색상 휠에서 색을 고르면 어울리는 8가지를 추천 (고르지 않으면 제목에서 자동으로)
  - 이 책에서 남긴 문장들
  - 이 책으로 문장 저장하러 가기
*/
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BookMarked, ChevronLeft, Palette } from 'lucide-react'
import { relativeDay } from '../../data/sample'
import { saveBook, setBookStatus } from '../../data/db'
import { autoTone, hueOf, paletteFor } from '../../data/spineTones'
import ColorWheel from './ColorWheel'
import { useBook, useQuotes } from '../../data/useData'
import type { ReadingStatus, Quote } from '../../data/types'
import { Button, Sheet } from '../../design/components'
import { statusLabel } from './Library'
import QuoteEditor from './QuoteEditor'
import './library.css'

const order: ReadingStatus[] = ['want', 'reading', 'paused', 'done']

export default function BookDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const book = useBook(id)
  const quotes = useQuotes()
  const [picked, setPicked] = useState<ReadingStatus | null>(null)
  const [tone, setTone] = useState<string | null>(null)
  const [hue, setHue] = useState<number | null>(null)
  const [wheelOpen, setWheelOpen] = useState(false)
  const [editQuote, setEditQuote] = useState<Quote | null>(null)


  /* 완독·잠시 멈춤은 그 순간에 누르는 것이라 날짜를 남김.
     '읽기 시작'은 실제로 읽기 시작한 날과 다를 때가 많아 남기지 않음. */
  const changeStatus = (next: ReadingStatus) => {
    setPicked(next)
    void setBookStatus(id, next)
  }

  /* 색은 안 골라도 됨. 고르면 그 색으로 저장되고, '자동'을 누르면 제목에서 정해진 색으로 돌아감 */
  const chooseTone = (next: string | undefined) => {
    setTone(next ?? '')
    if (book) void saveBook({ ...book, tone: next })
  }

  const dayText = (iso?: string) =>
    iso ? new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : null

  if (!book) {
    return (
      <main className="library">
        <p className="library__empty">찾는 책이 없어요.</p>
      </main>
    )
  }

  const status = picked ?? book.status
  const currentTone = tone === '' ? undefined : (tone ?? book.tone)
  const shownTone = currentTone ?? autoTone(book.title)
  const wheelHue = hue ?? hueOf(shownTone)
  const palette = paletteFor(wheelHue)
  const dates = { finishedAt: book.finishedAt, pausedAt: book.pausedAt }
  const myQuotes = quotes.filter((q) => q.bookId === book.id)

  return (
    <main className="library book-detail">
      <header className="library__top">
        <button type="button" className="library__back" aria-label="뒤로" onClick={() => navigate('/library')}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>

      <h1 className="book-detail__title serif">{book.title}</h1>
      {book.author && <p className="book-detail__author">{book.author}</p>}

      <div className="book-detail__spine" aria-hidden>
        <span style={{ background: shownTone }} />
      </div>

      <div className="book-detail__status">
        {order.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => changeStatus(s)}>
            {statusLabel[s]}
          </button>
        ))}
      </div>

      <section className="book-detail__tones">
        <h2 className="eyebrow">책등 색</h2>
        <div className="tone-row">
          {palette.map((t) => (
            <button
              key={t.id}
              type="button"
              className="tone-dot"
              aria-label={t.name}
              aria-pressed={currentTone?.toLowerCase() === t.id.toLowerCase()}
              style={{ background: t.id }}
              onClick={() => chooseTone(t.id)}
            />
          ))}
          <button type="button" className="tone-dot tone-dot--pick" aria-label="색 고르기" onClick={() => setWheelOpen(true)}>
            <Palette size={15} strokeWidth={1.5} />
          </button>
        </div>
        {currentTone && (
          <button type="button" className="text-btn tone-auto" onClick={() => chooseTone(undefined)}>
            자동으로 되돌리기
          </button>
        )}
      </section>

      <QuoteEditor quote={editQuote} onClose={() => setEditQuote(null)} />

      <Sheet open={wheelOpen} title="색 고르기" onClose={() => setWheelOpen(false)}>
        <div className="tone-pick">
          <ColorWheel hue={wheelHue} onHue={setHue} />
          <div className="tone-grid">
            {palette.map((t) => (
              <span key={t.id} className="tone">
                <span className="tone__chip" style={{ background: t.id }} />
                <span className="tone__name">{t.name}</span>
              </span>
            ))}
          </div>
        </div>
        <Button block onClick={() => setWheelOpen(false)}>
          완료
        </Button>
      </Sheet>

      {(dates.pausedAt || dates.finishedAt) && (
        <dl className="book-detail__dates">
          {dates.pausedAt && (
            <div>
              <dt>잠시 멈춤</dt>
              <dd>{dayText(dates.pausedAt)}</dd>
            </div>
          )}
          {dates.finishedAt && (
            <div>
              <dt>완독</dt>
              <dd>{dayText(dates.finishedAt)}</dd>
            </div>
          )}
        </dl>
      )}

      <section className="library__group">
        <h2 className="eyebrow">이 책에서 남긴 문장</h2>
        {myQuotes.length ? (
          <ul className="quote-list">
            {myQuotes.map((q) => (
              <li key={q.id} className="quote-item">
                <button type="button" className="quote-item__open" onClick={() => setEditQuote(q)}>
                  <blockquote className="quote-item__text serif">{q.text}</blockquote>
                  <p className="quote-item__source">
                    {q.page && `${q.page}쪽 · `}
                    {relativeDay(q.createdAt)}
                  </p>
                  {q.whyItStayed && <p className="quote-item__why">{q.whyItStayed}</p>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            className="library__empty library__empty--btn"
            onClick={() => navigate('/quote/new', { state: { kind: 'quote', ai: false, bookId: book.id, bookTitle: book.title } })}
          >
            아직 남긴 문장이 없어요. 눌러서 첫 문장을 남겨 보세요.
          </button>
        )}
        <button
          type="button"
          className="text-btn text-btn--accent book-detail__add"
          onClick={() => navigate('/quote/new', { state: { kind: 'quote', ai: false, bookId: book.id, bookTitle: book.title } })}
        >
          <BookMarked size={15} strokeWidth={1.5} /> 이 책에서 문장 남기기
        </button>
      </section>
    </main>
  )
}
