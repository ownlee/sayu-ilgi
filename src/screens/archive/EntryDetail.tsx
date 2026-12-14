/*
  기록 상세 (/entry/:id)
  원본 글이 가장 크게, AI 주석은 글 아래 여백에, 이어 둔 것은 맨 아래에.
  원본은 절대 주석으로 덮이지 않는다.
*/
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, ChevronLeft, Link2, PenLine, Trash2, X } from 'lucide-react'
import { Annotation, Button, Sheet, showToast } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { addLink, deleteEntry, removeLink } from '../../data/db'
import { useEntries, useEntry, useLinksOf, useNotes, useQuotes } from '../../data/useData'
import LinkPicker from './LinkPicker'
import ShareLine from '../friends/ShareLine'
import { entryPayload } from '../../sharing/api'
import { questions } from '../../data/seed/questions'
import type { LinkTarget } from '../../data/types'
import { AI_ENABLED } from '../../app/features'
import './archive.css'

const kindLabel = { free: '자유 기록', question: '질문', 'quote-note': '문장' } as const
const modeLabel = { together: '함께 생각하기', organize: '생각 정리하기' } as const

export default function EntryDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const entry = useEntry(id)
  const allEntries = useEntries()
  const allQuotes = useQuotes()
  const notes = useNotes(id)
  const connected = useLinksOf({ type: 'entry', id })
  const [picking, setPicking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!entry) {
    return (
      <main className="archive">
        <p className="archive__none">찾는 기록이 없어요</p>
      </main>
    )
  }

  const question = entry.questionText ?? questions.find((q) => q.id === entry.questionId)?.text
  const date = new Date(entry.createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })

  /* 이 기록과 이어 둔 것들 */
  const me: LinkTarget = { type: 'entry', id }

  const show = (t: LinkTarget) => {
    if (t.type === 'entry') {
      const e = allEntries.find((x) => x.id === t.id)
      return e && { key: e.id, to: `/entry/${e.id}`, label: kindLabel[e.kind], text: e.body, when: relativeDay(e.createdAt) }
    }
    const q = allQuotes.find((x) => x.id === t.id)
    return q && { key: q.id, to: '/library', label: '문장', text: q.text, when: relativeDay(q.createdAt) }
  }

  return (
    <main className="archive entry-detail">
      <header className="archive__top">
        <button type="button" className="entry-detail__back" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
        <span className="entry-detail__tools">
          <button
            type="button"
            className="icon-only"
            aria-label="이 기록 고치기"
            onClick={() => navigate('/write', { state: { kind: entry.kind === 'question' ? 'question' : 'free', ai: false, editId: entry.id } })}
          >
            <PenLine size={19} strokeWidth={1.5} />
          </button>
          <button type="button" className="icon-only entry-detail__del" aria-label="이 기록 지우기" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={19} strokeWidth={1.5} />
          </button>
        </span>
      </header>

      <p className="entry-detail__date">
        {date} · {kindLabel[entry.kind]}
        {entry.isDraft && ' · 쓰다 만 글'}
      </p>
      {question && <p className="entry-detail__question serif">{question}</p>}
      <p className="entry-detail__body">{entry.body}</p>

      {AI_ENABLED && notes.map((n) => (
        <Annotation key={n.id} label={`${modeLabel[n.mode]} · 주석`}>{n.body}</Annotation>
      ))}

      <ShareLine localId={entry.id} preview={entry.body} updatedAt={entry.updatedAt} build={() => entryPayload(entry, question)} />

      <section className="entry-detail__linked">
        <h2 className="eyebrow">이어 둔 생각</h2>
        {connected.length > 0 ? (
          <ul className="link-list">
            {connected.map(({ link, other }) => {
              const o = show(other)
              if (!o) return null
              return (
                <li key={link.id} className="linked-item">
                  <Link to={o.to} className="link-card">
                    <span className="link-card__meta">
                      {o.label} · {o.when}
                      {link.note && ` · ${link.note}`}
                    </span>
                    <span className="link-card__text">{o.text}</span>
                  </Link>
                  <button
                    type="button"
                    className="linked-item__cut"
                    aria-label="연결 끊기"
                    onClick={() => removeLink(link.id)}
                  >
                    <X size={15} strokeWidth={1.75} />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <button type="button" className="entry-detail__empty" onClick={() => setPicking(true)}>
            아직 이어 둔 생각이 없어요. 눌러서 이어 보세요.
          </button>
        )}
        <button type="button" className="text-btn text-btn--accent entry-detail__link" onClick={() => setPicking(true)}>
          <Link2 size={15} strokeWidth={1.5} /> 다른 생각과 잇기
        </button>
      </section>

      <Sheet open={confirmDelete} title="이 기록을 지울까요?" onClose={() => setConfirmDelete(false)}>
        <p className="actions__warn">글과 함께 달린 주석, 이어 둔 연결도 사라져요. 되돌릴 수 없어요.</p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            onClick={async () => {
              setConfirmDelete(false)
              await deleteEntry(entry.id)
              showToast('기록을 지웠어요')
              navigate(-1)
            }}
          >
            지우기
          </button>
        </div>
      </Sheet>

      <LinkPicker
        open={picking}
        self={me}
        exclude={connected.map((c) => c.other)}
        onClose={() => setPicking(false)}
        onPick={async (targets, note) => {
          for (const t of targets) await addLink(me, t, note)
          showToast(targets.length > 1 ? `${targets.length}개와 이었어요` : '이었어요')
        }}
      />

      <button
        type="button"
        className="text-btn text-btn--accent entry-detail__continue"
        onClick={() => navigate('/write', { state: { kind: 'free', ai: false, continueFrom: entry.id } })}
      >
        이 생각 이어 쓰기 <ArrowRight size={14} strokeWidth={1.5} />
      </button>
    </main>
  )
}
