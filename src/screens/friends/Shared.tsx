/*
  나눈 생각 (/shared) — 오늘 탭 위 '나 / 나눔' 전환으로 들어온다
  나와 친구들이 나눈 글을 최근 순으로. 새 답글이 있는 글에만 작은 점 하나.
  숫자 배지·좋아요 같은 경쟁 요소는 두지 않는다.
*/
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UsersRound } from 'lucide-react'
import { ViewSwitch } from '../../design/components'
import { friendlyError, useSession } from '../../sharing/client'
import { hasNewReplies, listSharedPosts, markSeen, useRemote } from '../../sharing/api'
import Thread, { Who } from './Thread'
import '../today/home.css'
import './friends.css'

export default function Shared() {
  const session = useSession()
  const me = session?.user.id

  return (
    <main className="share share--tab">
      <header className="home__top">
        <h1 className="home__date">나눈 생각</h1>
        <span className="home__icons">
          <ViewSwitch current="shared" />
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
  const shown = who ? posts.data.filter((p) => p.author_id === who) : posts.data

  return (
    <>
      {people.length > 1 && (
        <div className="who-filters" role="group" aria-label="사람별로 보기">
          <button type="button" className="who-chip who-chip--all" aria-pressed={!who} onClick={() => setWho(null)}>
            모두
          </button>
          {people.map((x) => (
            <button
              key={x.id}
              type="button"
              className="who-chip"
              aria-pressed={who === x.id}
              onClick={() => setWho(x.id)}
            >
              <Who id={x.id} name={x.name} me={x.id === me} small />
              {x.name}
            </button>
          ))}
        </div>
      )}
      <div className="thread-list">
        {shown.map((p) => (
          <Thread
            key={p.id}
            post={p}
            me={me}
            onChanged={posts.reload}
            onGone={posts.reload}
            linkToPost
            fresh={fresh?.has(p.id)}
          />
        ))}
      </div>
    </>
  )
}
