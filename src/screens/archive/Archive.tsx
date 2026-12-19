/*
  아카이브 탭 (/archive)
  날짜순 목록을 넘어 '다시 발견'할 수 있게 세 가지로 본다.
  - 흐름: 목록으로 보거나(달별로 묶음) 달력으로 보거나
  - 주제: 질문 주제 · 자유 기록 · 문장, 갈래마다 묶어서 (위 칩으로 한 갈래만)
  - 연결: 서로 이어진 것들을 한 묶음으로 (짝 단위가 아니라, 이어진 생각 전체가 한눈에)
  찾기는 평소엔 아이콘만, 누르면 열린다. 어느 보기에서나 함께 걸린다.
*/
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Sheet, showToast } from '../../design/components'
import { deleteEntry } from '../../data/db'
import { useLongPress } from '../../app/useLongPress'
import { CalendarDays, List, Search, X } from 'lucide-react'
import { bookEvents, relativeDay } from '../../data/sample'
import { useBooks, useEntries, useLinks, useNotes, useQuotes } from '../../data/useData'
import { questions } from '../../data/seed/questions'
import type { Entry, EntryKind, LinkTarget, QuestionCategory } from '../../data/types'
import MonthCalendar, { dayKey } from './MonthCalendar'
import { AI_ENABLED } from '../../app/features'
import './archive.css'

const kindLabel: Record<EntryKind, string> = { free: '자유 기록', question: '질문', 'quote-note': '문장' }

const categories: (QuestionCategory | '자유 기록' | '문장')[] = [
  '자기 탐구',
  '감정과 관계',
  '철학적 사유',
  '자유로운 글쓰기',
  '사고 실험과 상상',
  '성장과 변화',
  '자유 기록',
  '문장',
]

const monthLabel = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월`
}

const groupOf = (e: Entry) =>
  e.kind === 'free' ? '자유 기록' : e.kind === 'quote-note' ? '문장' : (e.category ?? '자기 탐구')

export default function Archive() {
  // 보던 보기(흐름·주제·연결)와 고른 갈래를 기억: 기록을 보고 돌아와도 그 자리 그대로
  const [view, setView] = useRemembered<'flow' | 'topic' | 'links'>('sayu:archive-view', 'flow')
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useRemembered<string | null>('sayu:archive-topic', null)
  const [openTopics, setOpenTopics] = useState<string[]>([]) // '더 보기'로 펼친 갈래
  const [flowMode, setFlowMode] = useRemembered<'list' | 'calendar'>('sayu:archive-flow', 'list')
  const [month, setMonth] = useState(() => new Date())
  const [pickedDay, setPickedDay] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  // 흐름 보기에서 종류로 거르기 (자유 기록·질문·문장)
  const [kind, setKind] = useRemembered<EntryKind | 'all'>('sayu:archive-kind', 'all')
  // 여러 개 골라 한 번에 지우기: 기록을 꾹 누르거나 '고르기'로 시작
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [asking, setAsking] = useState(false)
  const startPicking = (first?: string) => {
    setPicking(true)
    setPicked(new Set(first ? [first] : []))
  }
  const stopPicking = () => {
    setPicking(false)
    setPicked(new Set())
  }
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const longPress = useLongPress((id) => startPicking(id))
  const pick = { picking, picked, toggle, longPress }
  const removePicked = async () => {
    const ids = [...picked]
    for (const id of ids) await deleteEntry(id)
    setAsking(false)
    stopPicking()
    showToast(`${ids.length}개 기록을 지웠어요`)
  }

  const allLinks = useLinks()
  const allEntries = useEntries()
  const allQuotes = useQuotes()
  const allBooks = useBooks()

  const q = query.trim().toLowerCase()
  const questionOf = (id?: string) => questions.find((x) => x.id === id)?.text

  const books = useMemo(
    () => bookEvents(allBooks).filter((b) => !q || b.title.toLowerCase().includes(q)),
    [q, allBooks],
  )

  const entries = useMemo(
    () =>
      allEntries.filter(
        (e) => !q || [e.body, e.questionText, questionOf(e.questionId)].some((t) => t?.toLowerCase().includes(q)),
      ),
    [q, allEntries],
  )

  const flowEntries = useMemo(
    () => (kind === 'all' ? entries : entries.filter((e) => e.kind === kind)),
    [entries, kind],
  )

  /* 달별로 묶기 */
  const byMonth = useMemo(() => {
    const map = new Map<string, Entry[]>()
    for (const e of flowEntries) {
      const k = monthLabel(e.createdAt)
      map.set(k, [...(map.get(k) ?? []), e])
    }
    return [...map.entries()]
  }, [flowEntries])

  const countIn = (c: string) => entries.filter((e) => groupOf(e) === c).length

  /* 연결의 양쪽 끝을 실제 내용으로 */
  const resolve = (t: LinkTarget) => {
    if (t.type === 'entry') {
      const e = allEntries.find((x) => x.id === t.id)
      return (
        e && {
          to: `/entry/${e.id}`,
          label: kindLabel[e.kind],
          text: e.body,
          when: relativeDay(e.createdAt),
          at: e.createdAt,
        }
      )
    }
    const qt = allQuotes.find((x) => x.id === t.id)
    return qt && { to: '/library', label: '문장', text: qt.text, when: relativeDay(qt.createdAt), at: qt.createdAt }
  }
  /* 서로 이어진 것들을 한 묶음으로: A-B, B-C 를 따로 보이지 않고 A·B·C 한 묶음으로 */
  const clusters = useMemo(() => {
    const keyOf = (t: LinkTarget) => `${t.type}:${t.id}`
    const parent = new Map<string, string>()
    const find = (k: string): string => {
      const p = parent.get(k) ?? k
      if (p === k) return k
      const r = find(p)
      parent.set(k, r)
      return r
    }
    const targets = new Map<string, LinkTarget>()
    for (const l of allLinks) {
      const a = keyOf(l.a)
      const b = keyOf(l.b)
      targets.set(a, l.a)
      targets.set(b, l.b)
      parent.set(find(a), find(b))
    }
    const groups = new Map<string, { keys: Set<string>; notes: Set<string>; latest: string }>()
    for (const l of allLinks) {
      const root = find(keyOf(l.a))
      const g = groups.get(root) ?? { keys: new Set<string>(), notes: new Set<string>(), latest: '' }
      g.keys.add(keyOf(l.a))
      g.keys.add(keyOf(l.b))
      if (l.note) g.notes.add(l.note)
      if (l.createdAt > g.latest) g.latest = l.createdAt
      groups.set(root, g)
    }
    return [...groups.entries()]
      .map(([root, g]) => {
        const items = [...g.keys]
          .map((k) => {
            const r = resolve(targets.get(k)!)
            return r && { key: k, ...r }
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
          .sort((a, b) => a.at.localeCompare(b.at)) // 먼저 쓴 것부터: 생각이 이어진 순서
        return { root, notes: [...g.notes], latest: g.latest, items }
      })
      .filter((c) => c.items.length > 1)
      .filter((c) => !q || [...c.items.map((i) => i.text), ...c.notes].some((t) => t.toLowerCase().includes(q)))
      .sort((a, b) => b.latest.localeCompare(a.latest))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allLinks, allEntries, allQuotes, q])

  return (
    <main className="archive">
      <header className="archive__top">
        <h1 className="archive__title serif">아카이브</h1>
        {!searching && (
          <button type="button" className="icon-only" aria-label="찾기" onClick={() => setSearching(true)}>
            <Search size={20} strokeWidth={1.5} />
          </button>
        )}
      </header>

      {searching && (
        <div className="archive__search">
          <Search size={16} strokeWidth={1.5} aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="생각 찾기"
            aria-label="찾기"
          />
          <button
            type="button"
            aria-label="찾기 닫기"
            onClick={() => {
              setQuery('')
              setSearching(false)
            }}
          >
            <X size={15} strokeWidth={1.75} />
          </button>
        </div>
      )}

      <div className="archive__views">
        {(
          [
            ['flow', '흐름'],
            ['topic', '주제'],
            ['links', '연결'],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            className="view-btn"
            aria-pressed={view === v}
            onClick={() => {
              stopPicking()
              setView(v)
            }}
          >
            {label}
          </button>
        ))}
        {view === 'flow' && (
          <button
            type="button"
            className="archive__mode"
            aria-label={flowMode === 'list' ? '달력으로 보기' : '목록으로 보기'}
            onClick={() => {
              setFlowMode((v) => (v === 'list' ? 'calendar' : 'list'))
              setPickedDay(null)
            }}
          >
            {flowMode === 'list' ? <CalendarDays size={18} strokeWidth={1.5} /> : <List size={18} strokeWidth={1.5} />}
          </button>
        )}
      </div>

      {/* 흐름: 종류로 거르기 */}
      {view === 'flow' && allEntries.length > 0 && (
        <div className="kind-chips" role="group" aria-label="종류로 거르기">
          {(['all', 'free', 'question', 'quote-note'] as const).map((k) => {
            const n = k === 'all' ? entries.length : entries.filter((e) => e.kind === k).length
            if (k !== 'all' && !n) return null
            return (
              <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === 'all' ? '모두' : kindLabel[k]} <span className="kind-chips__n">{n}</span>
              </button>
            )
          })}
        </div>
      )}
      {view !== 'links' && allEntries.length > 0 && (
        <div className="pick-line">
          {picking ? (
            <>
              <span className="pick-line__count">{picked.size}개 골랐어요</span>
              <button
                type="button"
                className="text-btn"
                onClick={() => setPicked(new Set((view === 'flow' ? flowEntries : entries).map((e) => e.id)))}
              >
                {view === 'flow' && kind !== 'all' ? `${kindLabel[kind]} 모두 고르기` : '모두 고르기'}
              </button>
              <button type="button" className="text-btn" onClick={stopPicking}>
                취소
              </button>
            </>
          ) : (
            <>
              <span className="pick-line__count">꾹 누르면 여러 개를 골라 지울 수 있어요</span>
              <button type="button" className="text-btn" onClick={() => startPicking()}>
                고르기
              </button>
            </>
          )}
        </div>
      )}

      {/* 흐름 — 목록 */}
      {view === 'flow' &&
        flowMode === 'list' &&
        (byMonth.length ? (
          byMonth.map(([monthName, list]) => (
            <section key={monthName} className="archive__month">
              <h2 className="archive__month-label">{monthName}</h2>
              <ul className="entry-list">
                {list.map((e) => (
                  <EntryRow key={e.id} entry={e} question={questionOf(e.questionId)} {...pick} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="archive__none">{allEntries.length ? '찾는 생각이 없어요' : '아직 남긴 생각이 없어요. 오른쪽 아래 펜을 눌러 첫 생각을 남겨 보세요.'}</p>
        ))}

      {/* 흐름 — 달력 */}
      {view === 'flow' && flowMode === 'calendar' && (
        <>
          <MonthCalendar
            month={month}
            onMonth={(d) => {
              setMonth(d)
              setPickedDay(null)
            }}
            entries={flowEntries}
            books={kind === 'all' ? books : []}
            selected={pickedDay}
            onSelect={setPickedDay}
          />
          {pickedDay ? (
            <section className="archive__day">
              <h2 className="archive__month-label">{pickedDay.replace(/-/g, '. ')}</h2>
              <ul className="entry-list">
                {(kind === 'all' && !picking ? books : [])
                  .filter((b) => dayKey(b.at) === pickedDay)
                  .map((b) => (
                    <li key={`${b.bookId}-${b.what}`}>
                      <Link to={`/library/${b.bookId}`} className="entry-row book-event">
                        <span
                          className="book-event__spine"
                          style={{ background: b.tone ?? 'var(--line-strong)' }}
                          aria-hidden
                        />
                        <span>
                          <span className="entry-row__meta">
                            <span className="entry-row__kind">책 · {b.what}</span>
                          </span>
                          <span className="entry-row__body serif">{b.title}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                {flowEntries
                  .filter((e) => dayKey(e.createdAt) === pickedDay)
                  .map((e) => (
                    <EntryRow key={e.id} entry={e} question={questionOf(e.questionId)} {...pick} />
                  ))}
              </ul>
            </section>
          ) : (
            <p className="archive__hint">글을 쓴 날은 동그란 점, 책을 완독하거나 멈춘 날은 작은 책등 모양이에요.</p>
          )}
        </>
      )}

      {/* 주제 */}
      {view === 'topic' && (
        <>
          <div className="topic-chips">
            {categories.map((c) => {
              const n = countIn(c)
              if (!n) return null
              return (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={topic === c}
                  onClick={() => setTopic(topic === c ? null : c)}
                >
                  {c}
                </button>
              )
            })}
          </div>
          {categories
            .filter((c) => (!topic || topic === c) && countIn(c) > 0)
            .map((c) => {
              const list = entries.filter((e) => groupOf(e) === c)
              const opened = Boolean(topic) || openTopics.includes(c)
              const shown = opened ? list : list.slice(0, 3)
              return (
                <section key={c} className="archive__month">
                  <h2 className="archive__month-label topic-head">
                    <span>{c}</span>
                    <span>{list.length}</span>
                  </h2>
                  <ul className="entry-list">
                    {shown.map((e) => (
                      <EntryRow key={e.id} entry={e} question={questionOf(e.questionId)} {...pick} />
                    ))}
                  </ul>
                  {!opened && list.length > 3 && (
                    <button
                      type="button"
                      className="text-btn topic-more"
                      onClick={() => setOpenTopics((v) => [...v, c])}
                    >
                      {list.length - 3}개 더 보기
                    </button>
                  )}
                </section>
              )
            })}
          {!entries.length && <p className="archive__none">{allEntries.length ? '찾는 생각이 없어요' : '아직 남긴 생각이 없어요. 오른쪽 아래 펜을 눌러 첫 생각을 남겨 보세요.'}</p>}
        </>
      )}

      {/* 연결 */}
      {view === 'links' && (
        <>
          <p className="archive__hint">서로 이어 둔 생각을 한 묶음으로 모았어요. 먼저 쓴 것부터 차례로.</p>
          {clusters.map((c) => (
            <section key={c.root} className="cluster">
              <h2 className="archive__month-label topic-head">
                <span>{c.notes.length ? c.notes.join(' · ') : '이어 둔 생각'}</span>
                <span>{c.items.length}개</span>
              </h2>
              <ol className="cluster__items">
                {c.items.map((i) => (
                  <li key={i.key} className="cluster__item">
                    <Link to={i.to} className="cluster__link">
                      <span className="cluster__dot" aria-hidden />
                      <span className="link-card__meta">
                        {i.label} · {i.when}
                      </span>
                      <span className="link-card__text">{i.text}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {!clusters.length && <p className="archive__none">이어 둔 생각이 없어요</p>}
        </>
      )}
      {picking && (
        <div className="pick-actions">
          <Button disabled={!picked.size} onClick={() => setAsking(true)}>
            {picked.size ? `${picked.size}개 지우기` : '지울 기록을 골라 주세요'}
          </Button>
        </div>
      )}
      <Sheet open={asking} title={`기록 ${picked.size}개를 지울까요?`} onClose={() => setAsking(false)}>
        <p className="actions__warn">
          글과 함께 달린 주석, 이어 둔 연결도 사라져요. 되돌릴 수 없어요. 친구에게 나눈 글은 나눔 화면에 남아 있으니,
          내리려면 나눔에서 거둬 주세요.
        </p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setAsking(false)}>
            그만두기
          </Button>
          <button type="button" className="settings__danger" onClick={() => void removePicked()}>
            지우기
          </button>
        </div>
      </Sheet>
    </main>
  )
}

/* 이번에 앱을 쓰는 동안(탭을 닫기 전까지) 값을 기억하는 상태 */
function useRemembered<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  const set = (next: T | ((v: T) => T)) =>
    setValue((prev) => {
      const v = typeof next === 'function' ? (next as (v: T) => T)(prev) : next
      try {
        sessionStorage.setItem(key, JSON.stringify(v))
      } catch {
        /* 무시 */
      }
      return v
    })
  return [value, set] as const
}

type Pick = {
  picking?: boolean
  picked?: Set<string>
  toggle?: (id: string) => void
  longPress?: ReturnType<typeof useLongPress>
}
function EntryRow({
  entry,
  question,
  showTopic,
  picking,
  picked,
  toggle,
  longPress,
}: { entry: Entry; question?: string; showTopic?: boolean } & Pick) {
  const notes = useNotes(entry.id)
  const inner = (
    <>
      <span className="entry-row__meta">
        <span className="entry-row__kind">{showTopic ? groupOf(entry) : kindLabel[entry.kind]}</span>
        {entry.isDraft && <span className="entry-row__draft">쓰다 만 글</span>}
        {AI_ENABLED && notes.length > 0 && <span className="entry-row__note">주석</span>}
        <span className="entry-row__when">{relativeDay(entry.createdAt)}</span>
      </span>
      {(entry.questionText ?? question) && (
        <span className="entry-row__question serif">{entry.questionText ?? question}</span>
      )}
      <span className="entry-row__body">{entry.body}</span>
    </>
  )
  if (picking)
    return (
      <li>
        <button
          type="button"
          role="checkbox"
          aria-checked={!!picked?.has(entry.id)}
          className="entry-row entry-row--pick"
          onClick={() => toggle?.(entry.id)}
        >
          <span className="entry-row__pick-text">{inner}</span>
          <span className="pick-check" aria-hidden />
        </button>
      </li>
    )
  return (
    <li className="entry-row__li" {...(longPress ? longPress(entry.id) : {})}>
      <Link to={`/entry/${entry.id}`} className="entry-row">
        {inner}
      </Link>
    </li>
  )
}
