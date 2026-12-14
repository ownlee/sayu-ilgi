/*
  생각 잇기 — 무엇과 이을지 고르는 전체 화면 (찾기·이유를 쓰므로 작은 시트 대신)
  1) 찾아서 여러 개를 한 번에 고르고  2) 왜 이었는지 한 줄(없어도 됨)  3) 한꺼번에 잇기
*/
import { useState } from 'react'
import { Check, Search } from 'lucide-react'
import { EditorPage } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { useEntries, useQuotes } from '../../data/useData'
import type { LinkTarget } from '../../data/types'
import './archive.css'

const kindLabel = { free: '자유 기록', question: '질문', 'quote-note': '문장' } as const

type Candidate = { target: LinkTarget; label: string; text: string; when: string }

export default function LinkPicker({
  open,
  self,
  exclude,
  onClose,
  onPick,
}: {
  open: boolean
  self: LinkTarget
  exclude: LinkTarget[]
  onClose: () => void
  onPick: (targets: LinkTarget[], note: string) => void
}) {
  const entries = useEntries()
  const quotes = useQuotes()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Candidate[]>([])
  const [step, setStep] = useState<'pick' | 'why'>('pick')
  const [note, setNote] = useState('')

  const taken = [self, ...exclude]
  const isTaken = (t: LinkTarget) => taken.some((x) => x.type === t.type && x.id === t.id)
  const keyOf = (c: Candidate) => `${c.target.type}-${c.target.id}`
  const isChosen = (c: Candidate) => chosen.some((x) => keyOf(x) === keyOf(c))
  const toggle = (c: Candidate) =>
    setChosen((list) => (isChosen(c) ? list.filter((x) => keyOf(x) !== keyOf(c)) : [...list, c]))

  const all: Candidate[] = [
    ...entries.map((e) => ({
      target: { type: 'entry' as const, id: e.id },
      label: kindLabel[e.kind],
      text: e.body,
      when: relativeDay(e.createdAt),
    })),
    ...quotes.map((q) => ({
      target: { type: 'quote' as const, id: q.id },
      label: '문장',
      text: q.text,
      when: relativeDay(q.createdAt),
    })),
  ].filter((c) => !isTaken(c.target))

  const q = query.trim().toLowerCase()
  const list = all.filter((c) => !q || c.text.toLowerCase().includes(q))

  const close = () => {
    setQuery('')
    setChosen([])
    setStep('pick')
    setNote('')
    onClose()
  }

  return (
    <EditorPage
      open={open}
      title={step === 'why' ? '왜 이었나요?' : '무엇과 이을까요?'}
      onClose={() => (step === 'why' ? setStep('pick') : close())}
      onSave={() => {
        if (step === 'pick') return setStep('why')
        onPick(
          chosen.map((c) => c.target),
          note,
        )
        close()
      }}
      saveDisabled={!chosen.length}
      saveLabel={step === 'pick' ? (chosen.length ? `${chosen.length}개 고름 · 다음` : '이을 것을 골라 주세요') : `${chosen.length}개 잇기`}
    >
      {step === 'why' ? (
        <>
          <ul className="picker__chosen">
            {chosen.map((c) => (
              <li key={keyOf(c)} className="link-card link-card--chosen">
                <span className="link-card__meta">
                  {c.label} · {c.when}
                </span>
                <span className="link-card__text">{c.text}</span>
              </li>
            ))}
          </ul>
          <textarea
            className="editor-field picker__note"
            rows={3}
            autoFocus
            placeholder="이어 둔 이유 (없어도 괜찮아요)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="이어 둔 이유"
          />
          <button type="button" className="text-btn picker__back" onClick={() => setStep('pick')}>
            다시 고르기
          </button>
        </>
      ) : (
        <>
          <div className="picker__search">
            <Search size={16} strokeWidth={1.5} aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="기록이나 문장 찾기"
              aria-label="이을 것 찾기"
            />
          </div>
          <p className="picker__hint">여러 개를 한 번에 고를 수 있어요</p>
          <ul className="picker__list">
            {list.map((c) => (
              <li key={keyOf(c)}>
                <button
                  type="button"
                  className="picker__item"
                  aria-pressed={isChosen(c)}
                  onClick={() => toggle(c)}
                >
                  <span className="picker__check" aria-hidden>
                    {isChosen(c) && <Check size={14} strokeWidth={2} />}
                  </span>
                  <span className="picker__item-body">
                    <span className="link-card__meta">
                      {c.label} · {c.when}
                    </span>
                    <span className="link-card__text">{c.text}</span>
                  </span>
                </button>
              </li>
            ))}
            {!list.length && <li className="archive__none">이을 것이 없어요</li>}
          </ul>
        </>
      )}
    </EditorPage>
  )
}
