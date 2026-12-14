/*
  문장 저장 화면 (/quote/new)
  - 책을 먼저 등록하지 않아도 문장부터 저장할 수 있음 (브리프 C 원칙)
  - 문장(세리프) → 어디서 왔는지(책·페이지, 선택) → 왜 남았는지(선택)
  - 아래 저장 버튼은 키보드가 올라오면 키보드 바로 위로
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Plus, X } from 'lucide-react'
import { saveBook, saveQuote } from '../../data/db'
import { showToast } from '../../design/components'
import { useBooks } from '../../data/useData'
import type { WriteState } from './start'
import { useKeyboardInset } from './useKeyboardInset'
import './quote.css'

type Draft = { text: string; bookId: string; bookTitle: string; page: string; why: string }

const EMPTY: Draft = { text: '', bookId: '', bookTitle: '', page: '', why: '' }
const KEY = 'sayu:draft:quote'

const loadDraft = (): Draft => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
  } catch {
    return EMPTY
  }
}
const saveDraft = (d: Draft) => {
  try {
    if (d.text || d.why || d.bookTitle) localStorage.setItem(KEY, JSON.stringify(d))
    else localStorage.removeItem(KEY)
  } catch {
    /* 저장소를 못 쓰는 환경이면 조용히 넘어감 */
  }
}

/* 글 길이에 맞춰 칸이 늘어나게 */
function autoGrow(el: HTMLTextAreaElement | null, min: number) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.max(min, el.scrollHeight)}px`
}

export default function QuoteNew() {
  const navigate = useNavigate()
  const incoming = (useLocation().state ?? {}) as Partial<WriteState>
  const keyboard = useKeyboardInset()

  const initial = useMemo(() => {
    const saved = loadDraft()
    // 책에서 바로 들어왔으면 그 책을 미리 채움
    if (incoming.bookId) return { ...saved, bookId: incoming.bookId, bookTitle: incoming.bookTitle ?? '' }
    return saved
  }, [incoming.bookId, incoming.bookTitle])

  const [draft, setDraft] = useState<Draft>(initial)
  const [pickingBook, setPickingBook] = useState(false)
  const [saved] = useState(false) // 저장하면 들어온 곳으로 돌아가므로 지금은 늘 false
  const [hadDraft] = useState(() => Boolean(loadDraft().text))

  const books = useBooks()
  const reading = books.filter((b) => b.status === 'reading').slice(0, 4)

  const quoteRef = useRef<HTMLTextAreaElement>(null)
  const whyRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    quoteRef.current?.focus()
  }, [])
  useEffect(() => autoGrow(quoteRef.current, 96), [draft.text])
  useEffect(() => autoGrow(whyRef.current, 72), [draft.why])

  const set = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    saveDraft(next)
  }

  const onSave = async () => {
    const text = draft.text.trim()
    if (!text) return
    // 책 이름만 적고 고른 책이 없으면 그 책을 서재에도 만들어 둔다
    let bookId = draft.bookId
    if (!bookId && draft.bookTitle.trim()) {
      bookId = await saveBook({ title: draft.bookTitle.trim(), status: 'reading' })
    }
    await saveQuote({
      text,
      bookId: bookId || undefined,
      page: draft.page || undefined,
      whyItStayed: draft.why.trim() || undefined,
    })
    saveDraft(EMPTY)
    // 저장하면 들어온 곳(책 페이지·서재·오늘)으로 바로 돌아감. 들어온 곳이 없으면 서재의 문장으로
    showToast('문장을 남겼어요')
    if (((history.state as { idx?: number } | null)?.idx ?? 0) > 0) navigate(-1)
    else {
      try {
        sessionStorage.setItem('sayu:library-view', 'quotes')
      } catch {
        /* 무시 */
      }
      navigate('/library', { replace: true })
    }
  }

  const pickBook = (id: string, title: string) => {
    set({ bookId: id, bookTitle: title })
    setPickingBook(false)
  }

  if (saved) {
    return (
      <main className="quote-screen">
        <header className="quote__bar">
          <button type="button" className="quote__icon" aria-label="뒤로" onClick={() => navigate('/')}>
            <ChevronLeft size={24} strokeWidth={1.5} />
          </button>
        </header>
        <p className="quote__done-label">문장을 남겼어요</p>
        <blockquote className="quote__text quote__text--saved serif">{draft.text}</blockquote>
        {(draft.bookTitle || draft.page) && (
          <p className="quote__source">
            {draft.bookTitle}
            {draft.bookTitle && draft.page && ' · '}
            {draft.page && `${draft.page}쪽`}
          </p>
        )}
        {draft.why && <p className="quote__why-saved">{draft.why}</p>}
        <p className="quote__hint">서재의 ‘문장’에서 다시 볼 수 있어요.</p>
        <div className="quote__bottom" style={{ bottom: keyboard }}>
          <div className="quote__bottom-inner">
            <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/')}>
              완료
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="quote-screen">
      <header className="quote__bar">
        <button type="button" className="quote__icon" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>

      {/* 1. 문장 */}
      <textarea
        ref={quoteRef}
        className="quote__text serif"
        placeholder="마음에 남은 문장"
        value={draft.text}
        onChange={(e) => set({ text: e.target.value })}
        aria-label="문장"
      />
      {hadDraft && <p className="quote__draft">쓰다 만 문장을 불러왔어요</p>}

      {/* 2. 어디서 왔는지 — 없어도 됨 */}
      <section className="quote__block">
        {draft.bookTitle ? (
          <div className="quote__book">
            <button type="button" className="chip chip--on" onClick={() => setPickingBook(true)}>
              {draft.bookTitle}
            </button>
            <button
              type="button"
              className="quote__clear"
              aria-label="책 지우기"
              onClick={() => set({ bookId: '', bookTitle: '' })}
            >
              <X size={15} strokeWidth={1.75} />
            </button>
            <input
              className="quote__page"
              inputMode="numeric"
              placeholder="쪽"
              value={draft.page}
              onChange={(e) => set({ page: e.target.value.replace(/[^\d]/g, '') })}
              aria-label="페이지"
            />
          </div>
        ) : pickingBook ? (
          <div className="quote__picker">
            {reading.map((b) => (
              <button key={b.id} type="button" className="chip" onClick={() => pickBook(b.id, b.title)}>
                {b.title}
              </button>
            ))}
            <input
              className="quote__newbook"
              placeholder="다른 책 이름"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const v = (e.target as HTMLInputElement).value.trim()
                  if (v) pickBook('', v)
                }
              }}
              aria-label="책 이름 직접 쓰기"
            />
          </div>
        ) : (
          <button type="button" className="text-btn" onClick={() => setPickingBook(true)}>
            <Plus size={14} strokeWidth={1.75} /> 어디서 온 문장인가요 (없어도 괜찮아요)
          </button>
        )}
      </section>

      {/* 3. 왜 남았는지 — 없어도 됨 */}
      <section className="quote__block">
        <textarea
          ref={whyRef}
          className="quote__why"
          placeholder="이 문장이 마음에 남은 이유"
          value={draft.why}
          onChange={(e) => set({ why: e.target.value })}
          aria-label="마음에 남은 이유"
        />
      </section>

      <div className="quote__bottom" style={{ bottom: keyboard }}>
        <div className="quote__bottom-inner">
          <button type="button" className="btn btn--primary btn--block" onClick={() => void onSave()} disabled={!draft.text.trim()}>
            <Check size={18} strokeWidth={1.75} /> 문장 남기기
          </button>
        </div>
      </div>
    </main>
  )
}
