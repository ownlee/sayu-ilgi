/*
  남긴 문장 고치기 · 지우기
  - 문장 목록에서 문장을 누르면 화면 전체로 열린다 (작은 팝업에서 쓰지 않도록)
  - 문장은 '문장 저장' 화면과 같은 모양: 세리프 큰 글씨 + 왼쪽 선
  - 원본은 사용자가 직접 고칠 때만 바뀐다 (AI는 손대지 않음)
*/
import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { EditorPage } from '../../design/components'
import { deleteQuote, saveQuote } from '../../data/db'
import { useBooks } from '../../data/useData'
import type { Quote } from '../../data/types'
import ShareLine from '../friends/ShareLine'
import { quotePayload } from '../../sharing/api'
import '../write/quote.css'

/* 글 길이에 맞춰 칸이 늘어나게 */
function autoGrow(el: HTMLTextAreaElement | null, min: number) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.max(min, el.scrollHeight)}px`
}

export default function QuoteEditor({ quote, onClose }: { quote: Quote | null; onClose: () => void }) {
  const [text, setText] = useState('')
  const [page, setPage] = useState('')
  const [why, setWhy] = useState('')
  const [undo, setUndo] = useState<Quote | null>(null) // 방금 지운 문장 (되돌리기용)
  const books = useBooks()
  const bookTitle = quote ? (books.find((b) => b.id === quote.bookId)?.title ?? quote.source) : undefined

  const textRef = useRef<HTMLTextAreaElement>(null)
  const whyRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!quote) return
    setText(quote.text)
    setPage(quote.page ?? '')
    setWhy(quote.whyItStayed ?? '')
  }, [quote])

  useEffect(() => autoGrow(textRef.current, 96), [text, quote])
  useEffect(() => autoGrow(whyRef.current, 72), [why, quote])

  /* 되돌리기 안내는 5초 뒤 사라진다 */
  useEffect(() => {
    if (!undo) return
    const t = window.setTimeout(() => setUndo(null), 5000)
    return () => window.clearTimeout(t)
  }, [undo])

  const save = async () => {
    if (!quote || !text.trim()) return
    await saveQuote({ ...quote, text: text.trim(), page: page.trim() || undefined, whyItStayed: why.trim() || undefined })
    onClose()
  }

  const remove = async () => {
    if (!quote) return
    const kept = quote // 되돌릴 수 있게 들고 있는다
    await deleteQuote(quote.id)
    onClose()
    setUndo(kept)
  }

  return (
    <>
      <EditorPage
        open={Boolean(quote)}
        title="문장 고치기"
        onClose={onClose}
        onSave={() => void save()}
        saveDisabled={!text.trim()}
        action={
          <button type="button" className="sheet__action" aria-label="이 문장 지우기" onClick={() => void remove()}>
            <Trash2 size={18} strokeWidth={1.5} />
          </button>
        }
      >
        <textarea
          ref={textRef}
          className="quote__text serif"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="마음에 남은 문장"
          aria-label="문장"
        />

        <section className="quote__block">
          <div className="quote__book">
            <span className="quote-edit__book">{bookTitle ?? '책 없이 남긴 문장'}</span>
            <input
              className="quote__page"
              value={page}
              onChange={(e) => setPage(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="쪽"
              inputMode="numeric"
              aria-label="페이지"
            />
          </div>
        </section>

        <section className="quote__block">
          <textarea
            ref={whyRef}
            className="quote__why"
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            placeholder="이 문장이 마음에 남은 이유"
            aria-label="마음에 남은 이유"
          />
        </section>

        {quote && (
          <ShareLine
            localId={quote.id}
            preview={quote.text}
            thought={quote.whyItStayed}
            build={(withThought) => quotePayload(quote, withThought)}
            what="문장"
          />
        )}
      </EditorPage>

      {undo && (
        <div className="undo-bar" role="status">
          <span>문장을 지웠어요</span>
          <button
            type="button"
            onClick={() => {
              void saveQuote(undo)
              setUndo(null)
            }}
          >
            되돌리기
          </button>
        </div>
      )}
    </>
  )
}
