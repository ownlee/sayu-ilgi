/*
  나눈 글 보기 (/shared/:id)
  본문이 가장 크게, 답글은 글 아래 여백에 주석처럼 (가는 회색 선).
  답글의 답글은 한 단계까지. 답글 쓰기는 전체 화면.
*/
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { Button, EditorPage, Sheet, showToast } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { friendlyError, useSession } from '../../sharing/client'
import { addReply, deleteReply, getSharedPost, listReplies, markSeen, unshare, useRemote, type Reply } from '../../sharing/api'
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
  const replies = useRemote(() => listReplies(id), [id])
  const [writing, setWriting] = useState<{ parent: Reply | null } | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<Reply | null>(null)
  const [unsharing, setUnsharing] = useState(false)

  useEffect(() => {
    if (post.data) markSeen(post.data.id)
  }, [post.data, replies.data])

  if (post.loading && !post.data) return <p className="share__muted">불러오는 중…</p>
  if (post.error) return <p className="share__error">{friendlyError(post.error)}</p>
  if (!post.data) return <p className="share__lead">거둬들였거나 볼 수 없는 글이에요.</p>

  const p = post.data
  const mine = p.author_id === me
  const all = replies.data ?? []
  const tops = all.filter((r) => !r.parent_id)
  const childrenOf = (r: Reply) => all.filter((c) => c.parent_id === r.id)
  const nameOf = (r: Reply) => (r.author_id === me ? '나' : (r.author?.display_name ?? '친구의 친구'))
  const canDelete = (r: Reply) => r.author_id === me || mine

  const save = async () => {
    if (!writing || !text.trim()) return
    setBusy(true)
    try {
      await addReply(p.id, text, writing.parent?.id ?? null)
      setWriting(null)
      setText('')
      replies.reload()
      showToast('답글을 남겼어요')
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }

  const one = (r: Reply, child: boolean) => (
    <div key={r.id} className={child ? 'reply reply--child' : 'reply'}>
      <p className="reply__label">
        {nameOf(r)} · {relativeDay(r.created_at)}
      </p>
      <p className="reply__body">{r.body}</p>
      <div className="reply__tools">
        {!child && (
          <button type="button" className="text-btn" onClick={() => setWriting({ parent: r })}>
            답하기
          </button>
        )}
        {canDelete(r) && (
          <button type="button" className="text-btn" onClick={() => setRemoving(r)}>
            지우기
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      <p className="shared-post__meta">
        {mine ? '내가 나눈 글' : (p.author?.display_name ?? '친구')} · {relativeDay(p.shared_at)}
        {p.updated_at !== p.shared_at && ' · 다시 나눔'}
      </p>
      {p.question_text && <p className="shared-post__question serif">{p.question_text}</p>}
      <p className="shared-post__body">{p.body}</p>

      <section className="shared-post__replies">
        <h2 className="eyebrow">답글</h2>
        {replies.loading && !replies.data && <p className="share__muted">불러오는 중…</p>}
        {replies.data && tops.length === 0 && <p className="share__muted">아직 답글이 없어요.</p>}
        {tops.map((r) => (
          <div key={r.id}>
            {one(r, false)}
            {childrenOf(r).map((c) => one(c, true))}
          </div>
        ))}
        <Button variant="secondary" style={{ marginTop: 'var(--space-6)' }} onClick={() => setWriting({ parent: null })}>
          답글 남기기
        </Button>
        {(error || !!replies.error) && <p className="share__error">{error || friendlyError(replies.error)}</p>}
      </section>

      {mine && (
        <section className="share__block">
          <div className="share-line__row">
            <button type="button" className="text-btn text-btn--accent" onClick={() => navigate(`/entry/${p.local_entry_id}`)}>
              내 기록에서 보기
            </button>
            <button type="button" className="text-btn" onClick={() => setUnsharing(true)}>
              거두기
            </button>
          </div>
        </section>
      )}

      <EditorPage
        open={!!writing}
        title={writing?.parent ? '답글에 답하기' : '답글 남기기'}
        onClose={() => setWriting(null)}
        saveLabel="남기기"
        onSave={() => void save()}
        saveDisabled={busy || !text.trim()}
      >
        <div className="reply-editor__to">
          {writing?.parent ? `${nameOf(writing.parent)}의 답글에` : `${mine ? '내 글' : (p.author?.display_name ?? '친구') + '의 글'}에`}
          <p>{writing?.parent ? writing.parent.body : p.body}</p>
        </div>
        <textarea
          className="reply-editor__text"
          value={text}
          maxLength={5000}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          placeholder="떠오른 생각을 남겨 보세요"
          aria-label="답글"
        />
      </EditorPage>

      <Sheet open={!!removing} title="이 답글을 지울까요?" onClose={() => setRemoving(null)}>
        <p className="actions__warn">달린 답글도 함께 사라져요. 되돌릴 수 없어요.</p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setRemoving(null)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            onClick={async () => {
              const r = removing
              setRemoving(null)
              if (!r) return
              try {
                await deleteReply(r.id)
                replies.reload()
                showToast('답글을 지웠어요')
              } catch (e) {
                setError(friendlyError(e))
              }
            }}
          >
            지우기
          </button>
        </div>
      </Sheet>

      <Sheet open={unsharing} title="나눈 글을 거둘까요?" onClose={() => setUnsharing(false)}>
        <p className="actions__warn">친구들에게서 이 글과 달린 답글이 모두 사라져요. 내 기록 원본은 그대로 남아요.</p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setUnsharing(false)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            onClick={async () => {
              setUnsharing(false)
              try {
                await unshare(p.id)
                showToast('거둬들였어요')
                navigate(-1)
              } catch (e) {
                setError(friendlyError(e))
              }
            }}
          >
            거두기
          </button>
        </div>
      </Sheet>
    </>
  )
}
