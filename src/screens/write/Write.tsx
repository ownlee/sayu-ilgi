/*
  기록 작성 화면 (/write)
  - 종이 없이 바탕 위에 바로 쓰기
  - 쓰는 동안 자동으로 임시저장(이 기기 안에만)
  - 위: 뒤로 · AI 사유 파트너 스위치 / 아래: 저장(키보드가 올라오면 키보드 바로 위)
  - 질문으로 들어오면 질문을, 이어 쓰기로 들어오면 지난 생각을 종이 위에 보여 줌
  - 저장하면 원본 글은 그대로 두고, AI를 켰을 때만 글 아래에 주석 자리가 생김
    (실제 AI 연결은 6단계. 지금은 '예시 주석'으로 자리만 확인)
*/
import { useEffect, useMemo, useRef, useState } from 'react'
import { useKeyboardInset } from './useKeyboardInset'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Annotation, showToast } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { addLink, getSetting, saveEntry } from '../../data/db'
import { questionIndexForDate, questions } from '../../data/seed/questions'
import { useEntry } from '../../data/useData'
import type { WriteState } from './start'
import { useSession, friendlyError } from '../../sharing/client'
import { share as shareToFriends } from '../../sharing/api'
import { AI_ENABLED } from '../../app/features'
import './write.css'

type Mode = 'together' | 'organize'

const modeLabel: Record<Mode, string> = { together: '함께 생각하기', organize: '생각 정리하기' }

const sampleNote: Record<Mode, string> = {
  together:
    '이 생각이 처음 시작된 순간을 하나 떠올려 본다면 언제였을까요? 그때와 지금, 무엇이 달라졌는지 적어 보면 생각이 한 걸음 더 이어질지도 몰라요.',
  organize: '핵심 — 글의 중심 생각 한 줄 / 흐름 — 생각이 이어진 순서 / 발견 — 쓰면서 새로 알게 된 점. 이렇게 세 줄로 정리돼요.',
}

/* 임시저장: 브라우저 저장소. 실패해도 쓰기는 계속 되도록 try/catch */
const draftKey = (s: Partial<WriteState>) =>
  s.editId ? `sayu:draft:edit:${s.editId}` : `sayu:draft:${s.kind ?? 'free'}:${s.questionText ?? s.continueFrom ?? ''}`
const loadDraft = (key: string) => {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}
const saveDraft = (key: string, text: string) => {
  try {
    if (text) localStorage.setItem(key, text)
    else localStorage.removeItem(key)
  } catch {
    /* 저장소를 못 쓰는 환경이면 조용히 넘어감 */
  }
}

export default function Write() {
  const navigate = useNavigate()
  const state = (useLocation().state ?? {}) as Partial<WriteState>
  const key = useMemo(() => draftKey(state), [state])

  const [text, setText] = useState(() => loadDraft(key))
  const [ai, setAi] = useState(AI_ENABLED && Boolean(state.ai))
  const [mode, setMode] = useState<Mode>('together')
  // 친구와 나누기: 로그인했을 때만 보이고, 기본은 꺼짐 (개인 기록이 기본)
  const session = useSession()
  const me = session?.user.id
  const [share, setShare] = useState(false)
  const [saved] = useState(false) // 저장하면 기록 화면으로 넘어가므로 지금은 늘 false
  const continuing = useEntry(state.continueFrom ?? '')
  // 고치기: 원래 글을 불러와 그 자리에서 고친다 (쓰다 만 고친 글이 있으면 그걸 먼저)
  const editing = useEntry(state.editId ?? '')
  const isEdit = Boolean(state.editId)
  useEffect(() => {
    if (editing && !loadDraft(key)) setText(editing.body)
  }, [editing, key])
  const [draftNotice, setDraftNotice] = useState(() => Boolean(loadDraft(key)))
  const ref = useRef<HTMLTextAreaElement>(null)

  // 펜 버튼으로 바로 들어오면 AI는 설정의 기본값을 따름 (위 스위치로 언제든 바꿈)
  useEffect(() => {
    if (AI_ENABLED && state.ai === undefined) void getSetting('aiDefault', 'off').then((v) => setAi(v === 'on'))
  }, [state.ai])

  // 처음 들어오면 바로 쓸 수 있게 커서를 둠
  useEffect(() => {
    ref.current?.focus()
  }, [])

  const keyboard = useKeyboardInset()

  // 글 길이에 맞춰 쓰는 칸이 늘어남
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(240, el.scrollHeight)}px`
  }, [text, saved])

  const onChange = (v: string) => {
    setText(v)
    saveDraft(key, v)
    setDraftNotice(false)
  }

  const onSave = async () => {
    const body = text.trim()
    if (!body) return
    if (isEdit && editing) {
      // 원본 글만 바꾼다. AI 주석과 연결은 그대로 둔다
      await saveEntry({ ...editing, body })
      saveDraft(key, '')
      showToast('고쳤어요')
      navigate(-1)
      return
    }
    const id = await saveEntry(
      {
        kind: state.kind === 'question' ? 'question' : 'free',
        body,
        aiMode: ai ? mode : 'solo',
        questionText: state.questionText,
        isDraft: false,
      },
      // AI를 켰을 때만 주석을 함께 남긴다 (지금은 예시 글, 실제 AI는 다음 단계)
      ai ? { mode, body: sampleNote[mode] } : undefined,
    )
    if (state.continueFrom) await addLink({ type: 'entry', id }, { type: 'entry', id: state.continueFrom }, '이어 쓴 생각')
    saveDraft(key, '')
    // 나누기를 켰으면: 저장(원본은 기기 안) + 복사본을 친구에게 나누고, 나눈 글 화면으로 바로
    if (share && me) {
      try {
        const postId = await shareToFriends(me, { localId: id, body, questionText: state.questionText })
        showToast('저장하고 친구들과 나눴어요')
        navigate(`/shared/${postId}`, { replace: true })
      } catch (e) {
        showToast(`저장했지만 나누지 못했어요 · ${friendlyError(e)}`)
        navigate(`/entry/${id}`, { replace: true })
      }
      return
    }
    // 저장하면 '저장했어요' 화면에 머물지 않고, 그 기록 화면으로 바로 넘어감 (거기서 잇기·이어 쓰기)
    showToast(ai ? '저장했어요 · 글 아래에 주석이 달렸어요' : '저장했어요')
    navigate(`/entry/${id}`, { replace: true })
  }

  return (
    <main className="write">
      <header className="write__bar">
        <button type="button" className="write__icon" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>

        {isEdit && <span className="write__edit-label">글 고치기</span>}
        {AI_ENABLED && !saved && !isEdit && (
          <button
            type="button"
            role="switch"
            aria-checked={ai}
            className="ai-pill"
            onClick={() => setAi((v) => !v)}
          >
            <span className="ai-pill__dot" aria-hidden />
            {ai ? 'AI 켜짐' : 'AI 꺼짐'}
          </button>
        )}
        {!saved && !isEdit && me && (
          <button
            type="button"
            role="switch"
            aria-checked={share}
            aria-label="친구 공개"
            className="share-switch"
            onClick={() => setShare((v) => !v)}
          >
            친구 공개
            <span className="toggle" aria-hidden>
              <span className="toggle__knob" />
            </span>
          </button>
        )}

      </header>

      {/* 무엇에 대해 쓰는지 */}
      {(state.questionText ?? editing?.questionText) && (
        <p className="write__prompt serif">{state.questionText ?? editing?.questionText}</p>
      )}
      {continuing && (
        <div className="write__continue">
          <p className="eyebrow">{relativeDay(continuing.createdAt)}의 생각에서 이어 쓰기</p>
          <p className="write__continue-body">{continuing.body}</p>
        </div>
      )}

      {/* 쓰는 곳: 종이 없이 바탕 위에 바로 */}
      <div className="write__area">
        {saved ? (
          <p className="write__text">{text}</p>
        ) : (
          <textarea
            ref={ref}
            className="write__input"
            value={text}
            placeholder={state.questionText ? '떠오르는 대로 적어 보세요' : '지금 떠오르는 생각'}
            aria-label="기록 쓰기"
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </div>

      {/* 아래 안내 */}
      {!saved && (
        <div className="write__foot">
          {draftNotice && <p className="write__draft">쓰다 만 글을 불러왔어요</p>}
          {share && <p className="write__draft">저장하면 서로 친구인 사람에게 이 글이 보여요.</p>}
          {ai ? (
            <span className="write__modes">
              <span className="write__modes-label">저장하면 글 아래에 주석이 달려요</span>
              {(['together', 'organize'] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className="mode-chip"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                >
                  {modeLabel[m]}
                </button>
              ))}
            </span>
          ) : (
            <span>혼자 쓰기 · 쓰는 글은 이 기기에 자동으로 보관돼요</span>
          )}
          {/* 아직 아무것도 안 썼을 때만: 다른 방식으로 바로 바꾸기 */}
          {!text && !isEdit && state.kind !== 'question' && !state.continueFrom && (
            <span className="write__switch">
              <button
                type="button"
                className="mode-chip"
                onClick={() =>
                  navigate('/write', {
                    replace: true,
                    state: { kind: 'question', ai, questionText: questions[questionIndexForDate(new Date())].text },
                  })
                }
              >
                오늘의 질문으로 쓰기
              </button>
              <button type="button" className="mode-chip" onClick={() => navigate('/quote/new', { replace: true })}>
                문장 남기기
              </button>
            </span>
          )}
        </div>
      )}

      {/* 저장 후: 원본은 그대로, AI 주석은 따로 아래에 */}
      {saved && (
        <div className="write__after">
          {ai ? (
            <>
              <Annotation label={`${modeLabel[mode]} · 예시 주석 (AI 연결 전)`}>{sampleNote[mode]}</Annotation>
              <p className="write__note-hint">지금 주석은 예시예요. 실제 AI는 다음 단계에서 연결해요. 원본 글은 바뀌지 않아요.</p>
            </>
          ) : (
            <p className="write__note-hint">저장했어요. 아카이브에서 다시 볼 수 있어요.</p>
          )}
        </div>
      )}

      {/* 아래 저장 막대: 키보드가 올라오면 키보드 바로 위로 */}
      <div className="write__bottom" style={{ bottom: keyboard }}>
        <div className="write__bottom-inner">
          {saved ? (
            <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/')}>
              완료
            </button>
          ) : (
            <button type="button" className="btn btn--primary btn--block" onClick={() => void onSave()} disabled={!text.trim()}>
              {share ? '저장하고 친구에게 공개' : '저장'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
