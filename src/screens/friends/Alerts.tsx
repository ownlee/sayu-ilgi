/*
  알림 (/alerts) — 나눔 화면의 종 아이콘으로 들어온다
  내 글에 달린 친구 답글, 내 답글에 달린 답글을 새것부터. 처음 보는 것엔 작은 점.
  들어오면 모두 확인한 것으로 기록한다 (이 기기에만).
*/
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { relativeDay } from '../../data/sample'
import { friendlyError, useSession } from '../../sharing/client'
import { alertsFrom, alertsSeenAt, listSharedPosts, markAlertsSeen, useRemote } from '../../sharing/api'
import { Who } from './Thread'
import './friends.css'

export default function Alerts() {
  const navigate = useNavigate()
  const session = useSession()
  const me = session?.user.id
  return (
    <main className="share">
      <header className="share__top">
        <button type="button" className="share__back" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>
      <h1 className="share__title serif">알림</h1>
      {session === undefined && <p className="share__muted">확인하는 중…</p>}
      {session === null && <p className="share__lead">로그인하면 친구들이 남긴 답글을 여기서 볼 수 있어요.</p>}
      {me && <AlertList me={me} />}
    </main>
  )
}

function AlertList({ me }: { me: string }) {
  const posts = useRemote(() => listSharedPosts(), [me])
  // 들어온 순간의 '확인한 때'를 잡아 두고 새 점을 표시한 뒤, 확인한 것으로 기록
  const [seenAt] = useState(() => alertsSeenAt())
  useEffect(() => {
    if (posts.data) markAlertsSeen()
  }, [posts.data])

  if (posts.loading && !posts.data) return <p className="share__muted">불러오는 중…</p>
  if (posts.error) return <p className="share__error">{friendlyError(posts.error)}</p>
  const alerts = alertsFrom(posts.data ?? [], me)
  if (!alerts.length) return <p className="share__lead">아직 알림이 없어요. 친구가 내 글이나 내 답글에 답하면 여기에 모여요.</p>

  return (
    <ul className="my-replies">
      {alerts.map(({ reply: r, post: p, why }) => {
        const name = r.author?.display_name ?? '친구'
        return (
          <li key={r.id}>
            <Link to={`/shared/${p.id}`} className="my-reply">
              <span className="my-reply__to">
                <Who id={r.author_id} name={name} small />
                <span className="alert__who">{name}</span>님이 {why === 'reply' ? '내 답글에' : '내 글에'} 답했어요
                {r.created_at > seenAt && <span className="shared-card__dot alert__dot" aria-label="새 알림" />}
              </span>
              <span className="my-reply__body">{r.body}</span>
              <span className="my-reply__when">
                {relativeDay(r.created_at)} · {(p.body || p.quote_text || '').slice(0, 40)}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
