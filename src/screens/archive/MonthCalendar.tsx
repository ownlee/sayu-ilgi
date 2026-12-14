/*
  달력 보기
  - 글을 쓴 날에는 동그란 점, 책에 일이 있던 날(완독·잠시 멈춤)에는 작은 책등 모양
  - 몇 개인지는 세지 않음
  - 날짜를 누르면 그날 기록이 아래에 열림
*/
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { BookEvent, SampleEntry } from '../../data/sample'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']

/* 그 지역 시간 기준 날짜 열쇠 (2026-12-07) */
export const dayKey = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function MonthCalendar({
  month,
  onMonth,
  entries,
  books,
  selected,
  onSelect,
}: {
  month: Date
  onMonth: (next: Date) => void
  entries: SampleEntry[]
  books: BookEvent[]
  selected: string | null
  onSelect: (key: string | null) => void
}) {
  const year = month.getFullYear()
  const m = month.getMonth()
  const first = new Date(year, m, 1)
  const daysInMonth = new Date(year, m + 1, 0).getDate()
  const lead = first.getDay() // 1일 앞의 빈 칸

  const written = new Set(entries.map((e) => dayKey(e.createdAt)))
  const bookDays = new Set(books.map((b) => dayKey(b.at)))
  const todayKey = dayKey(new Date().toISOString())

  const cells: (number | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const keyOf = (day: number) => `${year}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  return (
    <section className="cal">
      <header className="cal__head">
        <button
          type="button"
          className="cal__nav"
          aria-label="지난달"
          onClick={() => onMonth(new Date(year, m - 1, 1))}
        >
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <h2 className="cal__month">
          {year}년 {m + 1}월
        </h2>
        <button
          type="button"
          className="cal__nav"
          aria-label="다음달"
          onClick={() => onMonth(new Date(year, m + 1, 1))}
        >
          <ChevronRight size={20} strokeWidth={1.5} />
        </button>
      </header>

      <div className="cal__weekdays" aria-hidden>
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="cal__grid">
        {cells.map((day, i) => {
          if (!day) return <span key={`x${i}`} className="cal__cell cal__cell--empty" />
          const key = keyOf(day)
          const has = written.has(key)
          const hasBook = bookDays.has(key)
          const any = has || hasBook
          return (
            <button
              key={key}
              type="button"
              className="cal__cell"
              data-has={any || undefined}
              data-today={key === todayKey || undefined}
              aria-pressed={selected === key}
              aria-label={`${m + 1}월 ${day}일${has ? ', 기록 있음' : ''}${hasBook ? ', 책 기록 있음' : ''}`}
              disabled={!any}
              onClick={() => onSelect(selected === key ? null : key)}
            >
              <span className="cal__num">{day}</span>
              <span className="cal__marks" aria-hidden>
                {has && <span className="cal__dot" />}
                {hasBook && <span className="cal__dot cal__dot--book" />}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
