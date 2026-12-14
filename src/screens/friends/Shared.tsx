/*
  나눈 생각 (/shared) — 오늘 탭 위 '나 / 나눔' 전환으로 들어온다
  나와 친구들이 나눈 글을 최근 순으로. 새 답글이 있는 글에만 작은 점 하나.
  숫자 배지·좋아요 같은 경쟁 요소는 두지 않는다.
*/
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { relativeDay } from '../../data/sample'
import { Bell, UsersRound } from 'lucide-react'
import { Button, Sheet, ViewSwitch, showToast } from '../../design/components'
import { friendlyError, useSession } from '../../sharing/client'
import { useNewAlertCount, hasNewReplies, listSharedPosts, markSeen, unshare, useRemote } from '../../sharing/api'
import Thread, { Who } from './Thread'
import '../today/home.css'
import './friends.css'

export default function Shared() {
  const newAlerts = useNewAlertCount()
  const session = useSession()
  const me = session?.user.id

  return (
    <main className="share share--tab">
      <header className="home__top">
        <h1 className="home__date">나눈 생각</h1>
        <span className="home__icons">
          <ViewSwitch current="shared" />
          <Link to="/alerts" className="home__lock share__bell" aria-label={newAlerts ? `알림 ${newAlerts}개` : '알림'}>
            <Bell size={18} strokeWidth={1.5} />
            {newAlerts > 0 && <span className="shared-card__dot" aria-hidden />}
          </Link>
          <Link to="/friends" className="home__lock" aria-label="친구">
            <UsersRound size={18} strokeWidth={1.5} />
          </Link>
        </span>
      </header>

      {session === undefined && <p className="share__muted">확인하는 중…</p>}
      {session === null && (
        <p className="share__lead">
          친구와 글을 나누려면 먼저 로그인해 주세요. <Link to="/friends">친구와 나누기</Link>에서 할 수 있어요.
        </p>
      )}
      {me && <PostList me={me} />}
    </main>
  )
}

function PostList({ me }: { me: string }) {
  const posts = useRemote(() => listSharedPosts(), [me])
  // 새 답글 점: 처음 보여 줄 때 한 번 정해 두고, 본 것으로 기록한다
  const [fresh, setFresh] = useState<Set<string> | null>(null)
  const [who, setWho] = useState<string | null>(null)
  // 여러 개 골라 한 번에 거두기: 내 글을 꾹 누르거나 '나' 필터의 '고르기'로 시작
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const press = useRef<number | null>(null)
  const pressed = useRef(false)
  useEffect(() => {
    if (!posts.data || fresh) return
    setFresh(new Set(posts.data.filter((p) => hasNewReplies(p, me)).map((p) => p.id)))
    posts.data.forEach((p) => markSeen(p.id))
  }, [posts.data, fresh, me])

  if (posts.loading && !posts.data) return <p className="share__muted">불러오는 중…</p>
  if (posts.error) return <p className="share__error">{friendlyError(posts.error)}</p>
  if (!posts.data || posts.data.length === 0)
    return (
      <p className="share__lead">
        아직 나눈 생각이 없어요. 기록을 열고 '친구와 나누기'를 누르면 여기에 모여요. 친구는{' '}
        <Link to="/friends">초대 링크</Link>로 맺을 수 있어요.
      </p>
    )

  // 사람별로 골라 보기: 나 → 최근에 나눈 친구 순
  const people: { id: string; name: string }[] = []
  for (const p of posts.data)
    if (!people.some((x) => x.id === p.author_id))
      people.push({ id: p.author_id, name: p.author_id === me ? '나' : (p.author?.display_name ?? '친구') })
  people.sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : 0))
  // 내가 남긴 답글 모아 보기 (새것부터). 볼 수 있는 글에 단 것만 모인다
  const MY_REPLIES = 'my-replies'
  const myReplies = posts.data
    .flatMap((p) => p.replies.filter((r) => r.author_id === me).map((r) => ({ r, p })))
    .sort((a, b) => b.r.created_at.localeCompare(a.r.created_at))
  const shown = picking
    ? posts.data.filter((p) => p.author_id === me)
    : who
      ? posts.data.filter((p) => p.author_id === who)
      : posts.data

  const startPicking = (first?: string) => {
    setWho(me)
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
  // 꾹 누르기 (0.5초). 손가락이 움직이면(스크롤) 취소
  const pressStart = (id: string) => {
    pressed.current = false
    press.current = window.setTimeout(() => {
      pressed.current = true
      navigator.vibrate?.(10)
      startPicking(id)
    }, 500)
  }
  const pressEnd = () => {
    if (press.current) window.clearTimeout(press.current)
    press.current = null
  }
  const removePicked = async () => {
    setBusy(true)
    const ids = [...picked]
    const results = await Promise.allSettled(ids.map((id) => unshare(id)))
    const failed = results.filter((r) => r.status === 'rejected').length
    setBusy(false)
    setAsking(false)
    stopPicking()
    posts.reload()
    showToast(failed ? `${ids.length - failed}개 거뒀어요 · ${failed}개는 실패했어요` : `${ids.length}개 거뒀어요`)
  }

  return (
    <>
      {(people.length > 1 || myReplies.length > 0) && (
        <div className="who-filters" role="group" aria-label="사람별로 보기">
          <button
            type="button"
            className="who-chip who-chip--all"
            aria-pressed={!who}
            onClick={() => {
              stopPicking()
              setWho(null)
            }}
          >
            모두
          </button>
          {people.map((x) => (
            <button
              key={x.id}
              type="button"
              className="who-chip"
              aria-pressed={who === x.id}
              onClick={() => {
                if (x.id !== me) stopPicking()
                setWho(x.id)
              }}
            >
              <Who id={x.id} name={x.name} me={x.id === me} small />
              {x.name}
            </button>
          ))}
          {myReplies.length > 0 && (
            <button
              type="button"
              className="who-chip who-chip--all"
              aria-pressed={who === MY_REPLIES}
              onClick={() => {
                stopPicking()
                setWho(MY_REPLIES)
              }}
            >
              내 답글 {myReplies.length}
            </button>
          )}
        </div>
      )}
      {(who === me || picking) && (
        <div className="pick-bar">
          {picking ? (
            <>
              <span className="pick-bar__count">{picked.size}개 골랐어요</span>
              <button type="button" className="text-btn" onClick={() => setPicked(new Set(shown.map((p) => p.id)))}>
                모두 고르기
              </button>
              <button type="button" className="text-btn" onClick={stopPicking}>
                취소
              </button>
            </>
          ) : (
            <>
              <span className="pick-bar__count">글을 꾹 누르면 여러 개를 고를 수 있어요</span>
              <button type="button" className="text-btn" onClick={() => startPicking()}>
                고르기
              </button>
            </>
          )}
        </div>
      )}
      {who === MY_REPLIES ? (
        <ul className="my-replies">
          {myReplies.map(({ r, p }) => (
            <li key={r.id}>
              <Link to={`/shared/${p.id}`} className="my-reply">
                <span className="my-reply__to">
                  <Who
                    id={p.author_id}
                    name={p.author_id === me ? '나' : (p.author?.display_name ?? '친구')}
                    me={p.author_id === me}
                    small
                  />
                  {p.author_id === me ? '내 글' : `${p.author?.display_name ?? '친구'}의 글`}
                  <span className="my-reply__src">{p.body || p.quote_text}</span>
                </span>
                <span className="my-reply__body">{r.body}</span>
                <span className="my-reply__when">
                  {relativeDay(r.created_at)}
                  {r.parent_id && ' · 답글에 단 답글'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={picking ? 'thread-list thread-list--picking' : 'thread-list'}>
          {shown.map((p) => {
            const mine = p.author_id === me
            return (
              <div
                key={p.id}
                className={picked.has(p.id) ? 'pick-item pick-item--on' : 'pick-item'}
                onPointerDown={mine && !picking ? () => pressStart(p.id) : undefined}
                onPointerUp={pressEnd}
                onPointerLeave={pressEnd}
                onPointerCancel={pressEnd}
                onPointerMove={(e) => (Math.abs(e.movementY) > 2 || Math.abs(e.movementX) > 2) && pressEnd()}
                onClickCapture={(e) => {
                  // 꾹 눌러 고르기를 시작한 그 손길은 글 열기로 이어지지 않게
                  if (pressed.current) {
                    e.preventDefault()
                    e.stopPropagation()
                    pressed.current = false
                  }
                }}
                onContextMenu={mine ? (e) => e.preventDefault() : undefined}
              >
                <Thread
                  post={p}
                  me={me}
                  onChanged={posts.reload}
                  onGone={posts.reload}
                  linkToPost
                  fresh={fresh?.has(p.id)}
                />
                {picking && (
                  <button
                    type="button"
                    className="pick-item__cover"
                    role="checkbox"
                    aria-checked={picked.has(p.id)}
                    aria-label="이 글 고르기"
                    onClick={() => toggle(p.id)}
                  >
                    <span className="pick-item__box" aria-hidden />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {picking && (
        <div className="pick-actions">
          <Button disabled={!picked.size} onClick={() => setAsking(true)}>
            {picked.size ? `${picked.size}개 거두기` : '거둘 글을 골라 주세요'}
          </Button>
        </div>
      )}

      <Sheet open={asking} title={`${picked.size}개를 거둘까요?`} onClose={() => setAsking(false)}>
        <p className="actions__warn">
          친구들에게서 고른 글과 달린 답글이 모두 사라져요. 이 기기의 내 기록 원본은 그대로 남아요.
        </p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setAsking(false)}>
            그만두기
          </Button>
          <button type="button" className="settings__danger" disabled={busy} onClick={() => void removePicked()}>
            {busy ? '거두는 중…' : '거두기'}
          </button>
        </div>
      </Sheet>
    </>
  )
}
