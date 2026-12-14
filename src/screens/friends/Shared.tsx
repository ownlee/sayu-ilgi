/*
  나눈 생각 (/shared) — 오늘 탭 위 작은 아이콘으로 들어온다
  나와 친구들이 나눈 글을 최근 순으로. 새 답글이 있는 글에만 작은 점 하나.
  숫자 배지·좋아요 같은 경쟁 요소는 두지 않는다.
*/
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, UsersRound } from 'lucide-react'
import { relativeDay } from '../../data/sample'
import { friendlyError, useSession } from '../../sharing/client'
import { hasNewReplies, listSharedPosts, useRemote } from '../../sharing/api'
import './friends.css'

export default function Shared() {
  const navigate = useNavigate()
  const session = useSession()
  const me = session?.user.id

  return (
    <main className="share">
      <header className="share__top">
        <button type="button" className="share__back" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
        <Link to="/friends" className="share__icon" aria-label="친구">
          <UsersRound size={19} strokeWidth={1.5} />
        </Link>
      </header>
      <h1 className="share__title serif">나눈 생각</h1>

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

  if (posts.loading && !posts.data) return <p className="share__muted">불러오는 중…</p>
  if (posts.error) return <p className="share__error">{friendlyError(posts.error)}</p>
  if (!posts.data || posts.data.length === 0)
    return (
      <p className="share__lead">
        아직 나눈 생각이 없어요. 기록을 열고 '친구와 나누기'를 누르면 여기에 모여요. 친구는{' '}
        <Link to="/friends">초대 링크</Link>로 맺을 수 있어요.
      </p>
    )

  return (
    <ul className="shared-list">
      {posts.data.map((p) => (
        <li key={p.id}>
          <Link to={`/shared/${p.id}`} className="shared-card">
            <span className="shared-card__meta">
              {hasNewReplies(p, me) && <span className="shared-card__dot" aria-label="새 답글" />}
              {p.author_id === me ? '나' : (p.author?.display_name ?? '친구')} · {relativeDay(p.updated_at)}
              {p.replies.length > 0 && ` · 답글 ${p.replies.length}`}
            </span>
            {p.question_text && <span className="shared-card__q serif" style={{ display: 'block' }}>{p.question_text}</span>}
            <span className="shared-card__text">{p.body}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
