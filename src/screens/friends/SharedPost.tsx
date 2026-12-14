/*
  나눈 글 보기 (/shared/:id)
  목록과 같은 묶음(Thread)을 하나만 크게. 답글의 답글은 한 단계까지, 쓰기는 전체 화면.
*/
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { friendlyError, useSession } from '../../sharing/client'
import { getSharedPost, markSeen, useRemote } from '../../sharing/api'
import Thread from './Thread'
import './friends.css'

export default function SharedPost() {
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
      {session === undefined && <p className="share__muted">확인하는 중…</p>}
      {session === null && (
        <p className="share__lead">
          이 글을 보려면 로그인해 주세요. <Link to="/friends">친구와 나누기</Link>
        </p>
      )}
      {me && <Post me={me} />}
    </main>
  )
}

function Post({ me }: { me: string }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const post = useRemote(() => getSharedPost(id), [id])

  useEffect(() => {
    if (post.data) markSeen(post.data.id)
  }, [post.data])

  if (post.loading && !post.data) return <p className="share__muted">불러오는 중…</p>
  if (post.error) return <p className="share__error">{friendlyError(post.error)}</p>
  if (!post.data) return <p className="share__lead">거둬들였거나 볼 수 없는 글이에요.</p>

  const p = post.data
  return (
    <>
      <div className="thread-list thread-list--single">
        <Thread post={p} me={me} onChanged={post.reload} onGone={() => navigate(-1)} />
      </div>
      {p.author_id === me && (
        <button type="button" className="text-btn text-btn--accent" style={{ marginTop: 'var(--space-6)' }} onClick={() => navigate(`/entry/${p.local_entry_id}`)}>
          내 기록에서 보기
        </button>
      )}
    </>
  )
}
