/*
  공통 부품 모음
  화면을 만들 때는 이 부품들을 가져다 조립합니다.
*/
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Archive, ChevronLeft, Library, PenLine, Sun } from 'lucide-react'
import { useKeyboardInset } from '../../screens/write/useKeyboardInset'
import './components.css'

/* ── 버튼 ── */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'soft' | 'secondary' | 'quiet'
  block?: boolean
}
export function Button({ variant = 'primary', block, className = '', ...rest }: ButtonProps) {
  const cls = ['btn', `btn--${variant}`, block ? 'btn--block' : '', className].filter(Boolean).join(' ')
  return <button type="button" className={cls} {...rest} />
}

/* ── 카드 ── */
export function Card({
  eyebrow,
  flat,
  glass,
  children,
}: {
  eyebrow?: ReactNode
  flat?: boolean
  glass?: boolean // 반투명: 가볍게 떠 있는 느낌
  children: ReactNode
}) {
  const cls = ['card', flat ? 'card--flat' : '', glass ? 'card--glass' : ''].filter(Boolean).join(' ')
  return (
    <section className={cls}>
      {eyebrow && <p className="card__eyebrow">{eyebrow}</p>}
      {children}
    </section>
  )
}

/* ── 태그 ── */
export function Tag({ accent, children }: { accent?: boolean; children: ReactNode }) {
  return <span className={accent ? 'tag tag--accent' : 'tag'}>{children}</span>
}

/* ── AI 주석: 원본 글 아래에 따로 달리는 메모 ── */
export function Annotation({ label, children }: { label: string; children: ReactNode }) {
  return (
    <aside className="annotation" aria-label={`AI 주석: ${label}`}>
      <p className="annotation__label">{label}</p>
      <div className="annotation__body">{children}</div>
    </aside>
  )
}

/* ── 책 문장 인용 ── */
export function Quote({ children, source }: { children: ReactNode; source?: string }) {
  return (
    <figure style={{ margin: 0 }}>
      <blockquote className="quote" style={{ margin: 0 }}>
        {children}
      </blockquote>
      {source && <figcaption className="quote__source">{source}</figcaption>}
    </figure>
  )
}

/* ── 하단 탭바: 오늘 · 아카이브 · 서재 ── */
const tabs = [
  { to: '/', label: '오늘', icon: Sun },
  { to: '/archive', label: '아카이브', icon: Archive },
  { to: '/library', label: '서재', icon: Library },
]
export function TabBar() {
  const { pathname } = useLocation()
  // '나눔' 화면(/shared)도 오늘 탭 안의 한 면이라 '오늘'을 켜 둔다
  const sharedView = pathname === '/shared'
  return (
    <nav className="tabbar" aria-label="주요 화면">
      <div className="tabbar__inner">
        {tabs.map(({ to, label, icon: Icon }) =>
          to === '/' && sharedView ? (
            <Link key={to} to={to} className="tabbar__item" aria-current="page">
              <Icon size={22} strokeWidth={1.5} aria-hidden />
              {label}
            </Link>
          ) : (
            <NavLink key={to} to={to} end className="tabbar__item">
              <Icon size={22} strokeWidth={1.5} aria-hidden />
              {label}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  )
}

/* ── 오늘 탭 위 '나 / 나눔' 전환 ──
   나: 내 기록만 있는 홈 / 나눔: 친구들과 나눈 글. 두 면은 섞지 않는다 */
export function ViewSwitch({ current, dot }: { current: 'me' | 'shared'; dot?: boolean }) {
  return (
    <span className="view-switch" role="tablist" aria-label="보기 전환">
      <Link to="/" replace role="tab" aria-selected={current === 'me'} className="view-switch__item">
        나
      </Link>
      <Link to="/shared" replace role="tab" aria-selected={current === 'shared'} className="view-switch__item">
        나눔
        {dot && <span className="view-switch__dot" aria-label="새 답글" />}
      </Link>
    </span>
  )
}

/* ── 쓰기 버튼: 어느 화면에서나 떠 있음 ── */
export function WriteButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="write-fab" onClick={onClick} aria-label="쓰기">
      <PenLine size={22} strokeWidth={1.5} aria-hidden />
    </button>
  )
}

/* ── 아래에서 올라오는 시트 ── */
export function Sheet({
  open,
  title,
  onClose,
  action,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  action?: ReactNode // 제목 오른쪽에 둘 버튼 (예: 지우기)
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet__handle" />
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </>
  )
}

/* ── 켜기/끄기 스위치 ── */
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="toggle-row" onClick={() => onChange(!checked)}>
      <span className="toggle-row__text">
        <span className="toggle-row__label">{label}</span>
        {description && <span className="toggle-row__desc">{description}</span>}
      </span>
      <span className="toggle" aria-hidden>
        <span className="toggle__knob" />
      </span>
    </button>
  )
}

/* ── 고르기 항목 (쓰기 종류, AI 모드 등) ── */
export function Choice({
  selected,
  title,
  description,
  icon,
  onSelect,
}: {
  selected: boolean
  title: string
  description?: string
  icon?: ReactNode
  onSelect: () => void
}) {
  return (
    <button type="button" className="choice" aria-pressed={selected} onClick={onSelect}>
      {icon && <span className="choice__icon">{icon}</span>}
      <span>
        <span className="choice__title" style={{ display: 'block' }}>{title}</span>
        {description && <span className="choice__desc" style={{ display: 'block' }}>{description}</span>}
      </span>
    </button>
  )
}

/* ── 전체 화면 쓰기 페이지 ──
  글을 쓰거나 고칠 때는 아래에서 올라오는 작은 시트 대신 화면 전체를 쓴다.
  - 위: 뒤로(닫기) · 제목 · 오른쪽 버튼(예: 지우기)
  - 아래: 저장 버튼. 키보드가 올라오면 키보드 바로 위에 붙는다
  시트(Sheet)는 이제 '고르기·확인'처럼 글을 쓰지 않는 곳에만 쓴다.
*/
export function EditorPage({
  open,
  title,
  onClose,
  action,
  saveLabel,
  onSave,
  saveDisabled,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  action?: ReactNode
  saveLabel?: ReactNode
  onSave?: () => void
  saveDisabled?: boolean
  children: ReactNode
}) {
  const keyboard = useKeyboardInset()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.dataset.editor = '1' // 탭바·쓰기 버튼을 숨긴다
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      delete document.body.dataset.editor
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="editor" role="dialog" aria-modal="true" aria-label={title}>
      <div className="editor__inner">
        <header className="editor__bar">
          <button type="button" className="editor__icon" aria-label="닫기" onClick={onClose}>
            <ChevronLeft size={24} strokeWidth={1.5} />
          </button>
          <h2 className="editor__title">{title}</h2>
          <span className="editor__action">{action}</span>
        </header>
        <div className="editor__body">{children}</div>
      </div>
      {onSave && (
        <div className="editor__bottom" style={{ bottom: keyboard }}>
          <div className="editor__bottom-inner">
            <button type="button" className="btn btn--primary btn--block" onClick={onSave} disabled={saveDisabled}>
              {saveLabel ?? '저장'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── 잠깐 떴다 사라지는 안내 ──
   저장한 뒤 다른 화면으로 넘어가도 "저장했어요"를 이어서 보여 주려고 앱 맨 바깥에 하나만 둔다.
   어디서든 showToast('문장을 남겼어요') 로 부른다. */
export type ToastAction = { label: string; onClick: () => void }
export function showToast(message: string, action?: ToastAction) {
  window.dispatchEvent(new CustomEvent('sayu:toast', { detail: { text: message, action } }))
}
export function Toast() {
  const [msg, setMsg] = useState<{ text: string; action?: ToastAction; id: number } | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ text: string; action?: ToastAction }>).detail
      setMsg({ ...d, id: Date.now() })
    }
    window.addEventListener('sayu:toast', on)
    return () => window.removeEventListener('sayu:toast', on)
  }, [])
  useEffect(() => {
    if (!msg) return
    // 버튼이 있으면 누를 시간을 조금 더 준다
    const t = window.setTimeout(() => setMsg(null), msg.action ? 4200 : 2400)
    return () => window.clearTimeout(t)
  }, [msg])
  if (!msg) return null
  return (
    <div key={msg.id} className={msg.action ? 'toast toast--action' : 'toast'} role="status">
      {msg.text}
      {msg.action && (
        <button
          type="button"
          className="toast__btn"
          onClick={() => {
            msg.action?.onClick()
            setMsg(null)
          }}
        >
          {msg.action.label}
        </button>
      )}
    </div>
  )
}
