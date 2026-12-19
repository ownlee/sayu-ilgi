/*
  서재 탭 (/library)
  - 책: 원목 책장에 책등이 꽂힌 모습. 읽는 중 → 읽고 싶은 → 잠시 멈춤 → 완독 순서로
  - 한 칸이 가득 차면 아랫칸으로 이어짐. 한 묶음이 3칸을 넘으면 접고 '더 보기'
  - 문장: 저장한 문장 모음 (책 없는 문장도 함께)
  - 책 추가(문장 보기에서는 문장 남기기)는 위 + 버튼. 오른쪽 아래 펜은 다른 탭과 같이 '바로 쓰기', 찾기는 아이콘만 두고 누르면 열림, 정렬은 보기 전환 줄 오른쪽
  - 책을 꾹 누르면 '정리 모드'. 책마다 숨김·삭제 단추가 뜨고, 그 상태에서 끌어 자리를 바꾼다
  - 숨긴 책은 맨 아래 칸에. 비밀번호를 정해 두면 그때 물어봄
  권수나 독서량을 세어 보여 주지 않음 (경쟁 느낌 피하기)
*/
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowDownAZ, Clock, EyeOff, ListOrdered, Lock, Plus, Search, X } from 'lucide-react'
import { Button, EditorPage, Sheet } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { db, checkHiddenCode, deleteBook, hasHiddenCode, reorderBooks, saveBook, setBookHidden, setHiddenCode } from '../../data/db'
import CodeSheet from './CodeSheet'
import QuoteEditor from './QuoteEditor'
import { autoTone } from '../../data/spineTones'
import { useBooks, useQuotes } from '../../data/useData'
import type { Book, ReadingStatus, Quote } from '../../data/types'
import './library.css'

const statusOrder: ReadingStatus[] = ['reading', 'want', 'paused', 'done']
export const statusLabel: Record<ReadingStatus, string> = {
  reading: '읽는 중',
  want: '읽고 싶은',
  paused: '잠시 멈춤',
  done: '완독',
}

/* 제목이 같으면 늘 같은 두께·높이·색이 되도록 (책장이 매번 달라 보이지 않게) */
/* 표지 색: 고른 색이 없으면 제목에서 늘 같은 색이 나오게 */
function coverTone(book: Book) {
  return book.tone ?? autoTone(book.title)
}


/* 책장 칸의 너비를 재서, 한 칸에 몇 권이 들어가는지 계산 */

export default function Library() {
  const navigate = useNavigate()
  // 책/문장 중 보던 쪽을 기억 (문장을 남기고 돌아와도 문장 보기 그대로)
  const [view, setViewState] = useState<'books' | 'quotes'>(() => {
    try {
      return sessionStorage.getItem('sayu:library-view') === 'quotes' ? 'quotes' : 'books'
    } catch {
      return 'books'
    }
  })
  const setView = (v: 'books' | 'quotes') => {
    setViewState(v)
    try {
      sessionStorage.setItem('sayu:library-view', v)
    } catch {
      /* 무시 */
    }
  }
  const books = useBooks()
  const quotes = useQuotes()
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'recent' | 'title' | 'mine'>('recent')
  const [searching, setSearching] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragPos, setDragPos] = useState({ x: 0, y: 0 })
  const [liveOrder, setLiveOrder] = useState<string[] | null>(null)
  const [confirming, setConfirming] = useState<Book | null>(null)
  const [editing, setEditing] = useState(false)
  const [filter, setFilter] = useState<ReadingStatus | 'all'>('all')
  const [editQuote, setEditQuote] = useState<Quote | null>(null)
  // 나눈 글의 '내 기록에서 보기'로 들어오면 그 문장을 바로 연다 (한 번만)
  const location = useLocation()
  const openQuote = (location.state as { openQuote?: string } | null)?.openQuote
  useEffect(() => {
    if (!openQuote) return
    void db.quotes.get(openQuote).then((q) => {
      if (q) {
        setView('quotes')
        setEditQuote(q as Quote)
      }
      // 주소 이동 없이 표시만 지운다 (이동하면 화면이 새로 그려져 열린 문장이 닫힘)
      window.history.replaceState({ ...window.history.state, usr: null }, '')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openQuote])
  const [codeFor, setCodeFor] = useState<'set' | 'enter' | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [pendingHide, setPendingHide] = useState<string | null>(null)
  const [form, setForm] = useState({ title: '', author: '', status: 'reading' as ReadingStatus })

  const addBook = async () => {
    const title = form.title.trim()
    if (!title) return
    await saveBook({ title, author: form.author.trim() || undefined, status: form.status })
    setForm({ title: '', author: '', status: 'reading' })
    setAdding(false)
  }

  /* ── 꾹 눌러 끌기 ──
     0.45초 누르고 있으면 책이 손끝을 따라온다. 다른 책 위로 가면 그 자리로 들어가고,
     아래에 나타나는 칸에 놓으면 숨기거나 지운다. */
  const pressTimer = useRef<number | undefined>(undefined)
  const dragged = useRef(false)
  const liveRef = useRef<string[] | null>(null)

  /* 자리 옮기기는 지금 화면에 보이는 목록 안에서 */
  const groupOf = (book: Book) =>
    book.hidden ? hiddenBooks : shownBooks.filter((b) => filter === 'all' || b.status === filter)

  const beginDrag = (b: Book, x: number, y: number) => {
    dragged.current = true
    const ids = groupOf(b).map((o) => o.id)
    liveRef.current = ids
    setLiveOrder(ids)
    setDragPos({ x, y })
    setDragId(b.id)
  }

  const startPress = (b: Book, e: React.PointerEvent) => {
    dragged.current = false
    const { clientX: x, clientY: y } = e
    // 정리 모드에서는 누르는 즉시 끌린다. 아니면 0.45초 눌러 정리 모드로 들어간다.
    if (editing) return beginDrag(b, x, y)
    pressTimer.current = window.setTimeout(() => {
      setEditing(true)
      beginDrag(b, x, y)
    }, 450)
  }
  const endPress = () => window.clearTimeout(pressTimer.current)

  useEffect(() => {
    if (!dragId) return
    const book = books.find((b) => b.id === dragId)

    const onMove = (e: PointerEvent) => {
      setDragPos({ x: e.clientX, y: e.clientY })
      const el = document.elementFromPoint(e.clientX, e.clientY)
      const overId = el?.closest('.book-card')?.getAttribute('data-id')
      const ids = liveRef.current
      if (!overId || !ids || overId === dragId || !ids.includes(overId)) return
      const next = ids.filter((id) => id !== dragId)
      next.splice(ids.indexOf(overId), 0, dragId)
      liveRef.current = next
      setLiveOrder(next)
    }
    // 끄는 동안 화면이 같이 밀리지 않게
    const stop = (e: TouchEvent) => e.preventDefault()

    const onUp = async () => {
      const ids = liveRef.current
      setDragId(null)
      setLiveOrder(null)
      liveRef.current = null
      window.setTimeout(() => {
        dragged.current = false // 끝난 뒤에는 평소처럼 눌러서 열 수 있게
      }, 0)
      if (!book || !ids) return
      await reorderBooks(ids)
      setSort('mine')
    }

    document.body.dataset.dragging = '1' // 끄는 동안 탭바·쓰기 버튼은 비켜 준다
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('touchmove', stop, { passive: false })
    return () => {
      delete document.body.dataset.dragging
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('touchmove', stop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragId, books])

  /* 숨기기 — 비밀번호가 없으면 먼저 정하게 */
  const hide = async (book: Book) => {
    if (book.hidden) return void setBookHidden(book.id, false)
    if (await hasHiddenCode()) return void setBookHidden(book.id, true)
    setPendingHide(book.id)
    setCodeFor('set')
  }

  const openHidden = async () => {
    if (unlocked) return setUnlocked(false)
    if (await hasHiddenCode()) setCodeFor('enter')
    else setUnlocked(true)
  }

  const quoteCount = (bookId: string) => quotes.filter((q) => q.bookId === bookId).length

  const q = query.trim().toLowerCase()
  const hit = (...fields: (string | undefined)[]) => !q || fields.some((f) => f?.toLowerCase().includes(q))

  // 최근순: 최근에 넣은 책이 왼쪽 / 제목순: 가나다
  const arrange = (list: Book[]) =>
    [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, 'ko')
      if (sort === 'mine') return (a.order ?? 1e9) - (b.order ?? 1e9) || b.createdAt.localeCompare(a.createdAt)
      return b.createdAt.localeCompare(a.createdAt)
    })

  /* 책 보기일 때만 뒤 배경까지 나무. 문장은 읽는 곳이라 종이색을 지킨다 */
  useEffect(() => {
    document.body.dataset.room = view === 'books' ? 'shelf' : 'library'
    return () => {
      delete document.body.dataset.room
    }
  }, [view])

  const shownBooks = arrange(books.filter((b) => !b.hidden && hit(b.title, b.author)))
  const hiddenBooks = arrange(books.filter((b) => b.hidden))
  const filtered = shownBooks.filter((b) => filter === 'all' || b.status === filter)
  const visible =
    liveOrder && filtered.some((b) => b.id === dragId)
      ? [...filtered].sort((a, b) => liveOrder.indexOf(a.id) - liveOrder.indexOf(b.id))
      : filtered

  const shownQuotes = quotes.filter((qt) =>
    hit(qt.text, qt.whyItStayed, qt.source, books.find((b) => b.id === qt.bookId)?.title),
  )

  return (
    <main className="library">
      <div className="library__head">
      <header className="library__top">
        <h1 className="library__title serif">서재</h1>
        <span className="library__head-actions">
          {!searching && (
            <button type="button" className="icon-only" aria-label="찾기" onClick={() => setSearching(true)}>
              <Search size={20} strokeWidth={1.5} />
            </button>
          )}
          <button
            type="button"
            className="icon-only"
            aria-label={view === 'books' ? '책 추가' : '문장 남기기'}
            onClick={() => (view === 'books' ? setAdding(true) : navigate('/quote/new'))}
          >
            <Plus size={22} strokeWidth={1.5} />
          </button>
        </span>
      </header>

      <div className="library__views">
        <button type="button" className="view-btn" aria-pressed={view === 'books'} onClick={() => setView('books')}>
          책
        </button>
        <button type="button" className="view-btn" aria-pressed={view === 'quotes'} onClick={() => setView('quotes')}>
          문장
        </button>
        {view === 'books' && editing && (
          <button type="button" className="text-btn library__sort" onClick={() => setEditing(false)}>
            완료
          </button>
        )}
        {view === 'books' && !editing && (
          <button
            type="button"
            className="text-btn library__sort"
            onClick={() => setSort((v) => (v === 'recent' ? 'title' : v === 'title' ? 'mine' : 'recent'))}
          >
            {sort === 'recent' && (
              <>
                <Clock size={14} strokeWidth={1.5} /> 최근순
              </>
            )}
            {sort === 'title' && (
              <>
                <ArrowDownAZ size={14} strokeWidth={1.5} /> 제목순
              </>
            )}
            {sort === 'mine' && (
              <>
                <ListOrdered size={14} strokeWidth={1.5} /> 내 순서
              </>
            )}
          </button>
        )}
      </div>
      </div>

      {searching && (
        <div className="library__search">
          <Search size={16} strokeWidth={1.5} aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={view === 'books' ? '책 제목이나 지은이' : '문장 찾기'}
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

      {view === 'books' ? (
        <>
          <div className="book-filters">
            {(['all', ...statusOrder] as const).map((f) => {
              const count = f === 'all' ? shownBooks.length : shownBooks.filter((b) => b.status === f).length
              if (f !== 'all' && !count) return null
              return (
                <button
                  key={f}
                  type="button"
                  className="chip"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f === 'all' ? '전체' : statusLabel[f]} {count}
                </button>
              )
            })}
          </div>

          <ul
            className="book-list"
            data-editing={editing || undefined}
            onClick={(e) => {
              if (editing && !dragged.current && e.target === e.currentTarget) setEditing(false)
            }}
          >
            {visible.map((b) => (
              <li key={b.id}>
                <Link
                  to={`/library/${b.id}`}
                  className="book-card"
                  draggable={false}
                  data-id={b.id}
                  data-edit={editing || undefined}
                  data-dragging={b.id === dragId || undefined}
                  onPointerDown={(e) => startPress(b, e)}
                  onPointerUp={endPress}
                  onPointerLeave={endPress}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => {
                    if (dragged.current || editing) e.preventDefault()
                  }}
                >
                  <span className="book-card__cover" style={{ background: coverTone(b) }}>
                    <span className="book-card__cover-title serif">{b.title}</span>
                  </span>
                  <span className="book-card__body">
                    <span className="book-card__title">{b.title}</span>
                    {b.author && <span className="book-card__author">{b.author}</span>}
                    <span className="tag-status" data-status={b.status}>
                      {statusLabel[b.status]}
                    </span>
                    {quoteCount(b.id) > 0 && (
                      <span className="book-card__meta">모아 둔 문장 {quoteCount(b.id)}개</span>
                    )}
                  </span>
                  {editing && (
                    <span className="book-card__tools">
                      <button
                        type="button"
                        className="row-btn"
                        aria-label={`${b.title} ${b.hidden ? '숨김 풀기' : '숨기기'}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.preventDefault()
                          void hide(b)
                        }}
                      >
                        <EyeOff size={16} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        className="row-btn row-btn--del"
                        aria-label={`${b.title} 삭제`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.preventDefault()
                          setConfirming(b)
                        }}
                      >
                        <X size={16} strokeWidth={2} />
                      </button>
                    </span>
                  )}
                </Link>
              </li>
            ))}
            {!shownBooks.length && (
              <li className="library__none">{books.length ? '찾는 책이 없어요' : '아직 책이 없어요. 위의 + 를 눌러 읽는 책을 더해 보세요.'}</li>
            )}
          </ul>

          <button type="button" className="text-btn book-list__hidden" onClick={() => void openHidden()}>
            <Lock size={13} strokeWidth={1.5} /> 숨긴 책{unlocked ? ' · 닫기' : ''}
          </button>
          {unlocked && (
            <ul className="book-list">
              {hiddenBooks.map((b) => (
                <li key={b.id}>
                  <Link to={`/library/${b.id}`} className="book-card">
                    <span className="book-card__cover" style={{ background: coverTone(b) }}>
                      <span className="book-card__cover-title serif">{b.title}</span>
                    </span>
                    <span className="book-card__body">
                      <span className="book-card__title">{b.title}</span>
                      {b.author && <span className="book-card__author">{b.author}</span>}
                    </span>
                    <span className="book-card__tools">
                      <button
                        type="button"
                        className="row-btn"
                        aria-label={`${b.title} 숨김 풀기`}
                        onClick={(e) => {
                          e.preventDefault()
                          void hide(b)
                        }}
                      >
                        <EyeOff size={16} strokeWidth={1.5} />
                      </button>
                    </span>
                  </Link>
                </li>
              ))}
              {!hiddenBooks.length && <li className="library__none">숨긴 책이 없어요</li>}
            </ul>
          )}
        </>
      ) : (
        <ul className="quote-list">
          {shownQuotes.map((q) => {
            const book = books.find((b) => b.id === q.bookId)
            return (
              <li key={q.id} className="quote-item">
                <button type="button" className="quote-item__open" onClick={() => setEditQuote(q)}>
                  <blockquote className="quote-item__text serif">{q.text}</blockquote>
                  <p className="quote-item__source">
                    {book ? book.title : q.source ?? '책 없이 남긴 문장'}
                    {q.page && ` · ${q.page}쪽`}
                    {` · ${relativeDay(q.createdAt)}`}
                  </p>
                  {q.whyItStayed && <p className="quote-item__why">{q.whyItStayed}</p>}
                </button>
              </li>
            )
          })}
          {!shownQuotes.length && (
            <li className="library__none">{quotes.length ? '찾는 문장이 없어요' : '아직 남긴 문장이 없어요. 책이 없어도 문장부터 남길 수 있어요.'}</li>
          )}
        </ul>
      )}

      {dragId && (
        <div className="drag-ghost" style={{ left: dragPos.x, top: dragPos.y }} aria-hidden>
          {books.find((b) => b.id === dragId)?.title}
        </div>
      )}

      <Sheet open={Boolean(confirming)} title={confirming?.title ?? ''} onClose={() => setConfirming(null)}>
        <p className="actions__warn">
          책을 지워요. 이 책에서 남긴 문장은 그대로 남고, 책 이름만 떨어져 나가요. 되돌릴 수 없어요.
        </p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setConfirming(null)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            onClick={() => {
              if (confirming) void deleteBook(confirming.id)
              setConfirming(null)
            }}
          >
            지우기
          </button>
        </div>
      </Sheet>


      <QuoteEditor quote={editQuote} onClose={() => setEditQuote(null)} />

      <CodeSheet
        open={codeFor !== null}
        mode={codeFor ?? 'enter'}
        onClose={() => {
          setCodeFor(null)
          setPendingHide(null)
        }}
        onSubmit={async (code) => {
          if (codeFor === 'set') {
            await setHiddenCode(code)
            if (pendingHide) await setBookHidden(pendingHide, true)
            setPendingHide(null)
            setCodeFor(null)
            return true
          }
          if (!(await checkHiddenCode(code))) return false
          setUnlocked(true)
          setCodeFor(null)
          return true
        }}
      />

      <EditorPage
        open={adding}
        title="책 추가"
        onClose={() => setAdding(false)}
        onSave={() => void addBook()}
        saveDisabled={!form.title.trim()}
        saveLabel="서재에 두기"
      >
        <input
          className="editor-line serif"
          autoFocus
          placeholder="책 제목"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          aria-label="책 제목"
        />
        <div style={{ height: 'var(--space-4)' }} />
        <input
          className="editor-line"
          placeholder="지은이 (없어도 괜찮아요)"
          value={form.author}
          onChange={(e) => setForm({ ...form, author: e.target.value })}
          aria-label="지은이"
        />
        <span className="editor-label">읽기 상태</span>
        <div className="library__status-pick">
          {statusOrder.map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              aria-pressed={form.status === s}
              onClick={() => setForm({ ...form, status: s })}
            >
              {statusLabel[s]}
            </button>
          ))}
        </div>
        <button type="button" className="text-btn library__quote-first" onClick={() => navigate('/quote/new')}>
          책 없이 문장부터 남기기
        </button>
      </EditorPage>
    </main>
  )
}
