/*
  나눈 글 한 묶음: 글 + 그 아래 답글 전부
  - 글과 답글 옆 ⋯ 를 누르면 할 수 있는 일(답글 달기·고치기·지우기·거두기)을 고르는 시트가 뜬다
  - 쓰거나 고치는 곳은 전체 화면 (EditorPage)
  - 목록(/shared)과 글 보기(/shared/:id)가 같은 부품을 쓴다
*/
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { Button, EditorPage, Sheet, showToast } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { friendlyError } from '../../sharing/client'
import { addReply, deleteReply, editMyPost, unshare, updateReply, type Reply, type SharedPost } from '../../sharing/api'
import './friends.css'

type Menu = { kind: 'post' } | { kind: 'reply'; reply: Reply }
type Editor =
  | { kind: 'reply'; parent: Reply | null }
  | { kind: 'edit-post' }
  | { kind: 'edit-reply'; reply: Reply }
type Confirm = { kind: 'unshare' } | { kind: 'delete-reply'; reply: Reply }

export default function Thread({
  post,
  me,
  onChanged,
  onGone,
  linkToPost,
  fresh,
}: {
  post: SharedPost
  me: string
  onChanged: () => void
  onGone?: () => void
  linkToPost?: boolean
  fresh?: boolean // 지난번에 본 뒤 새 답글이 달림
}) {
  const [menu, setMenu] = useState<Menu | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const mine = post.author_id === me
  const all = [...post.replies].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const tops = all.filter((r) => !r.parent_id)
  const childrenOf = (r: Reply) => all.filter((c) => c.parent_id === r.id)
  const nameOf = (r: { author_id: string; author: { display_name: string } | null }) =>
    r.author_id === me ? '나' : (r.author?.display_name ?? '이름 없음')

  const open = (e: Editor, initial = '') => {
    setMenu(null)
    setText(initial)
    setEditor(e)
  }

  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true)
    setError('')
    try {
      await job()
      showToast(done)
      onChanged()
      return true
    } catch (e) {
      setError(friendlyError(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!editor || !text.trim()) return
    const ok =
      editor.kind === 'reply'
        ? await run(() => addReply(post.id, text, editor.parent?.id ?? null), '답글을 남겼어요')
        : editor.kind === 'edit-post'
          ? await run(() => editMyPost(post, text), '고쳤어요')
          : await run(() => updateReply(editor.reply.id, text), '고쳤어요')
    if (ok) setEditor(null)
  }

  const more = (label: string, m: Menu) => (
    <button type="button" className="thread__more" aria-label={label} onClick={() => setMenu(m)}>
      <MoreHorizontal size={18} strokeWidth={1.5} />
    </button>
  )

  const replyRow = (r: Reply, child: boolean) => {
    const canEdit = r.author_id === me
    const canDelete = canEdit || mine
    const canAnswer = !child
    return (
      <div key={r.id} className={child ? 'reply reply--child' : 'reply'}>
        <div className="reply__head">
          <p className="reply__label">
            {nameOf(r)} · {relativeDay(r.created_at)}
          </p>
          {(canEdit || canDelete || canAnswer) && more('답글에서 할 일', { kind: 'reply', reply: r })}
        </div>
        <p className="reply__body">{r.body}</p>
      </div>
    )
  }

  const menuReply = menu?.kind === 'reply' ? menu.reply : null

  return (
    <article className="thread">
      <div className="thread__head">
        <p className="thread__meta">
          {fresh && <span className="shared-card__dot" aria-label="새 답글" />}
          {mine ? '나' : (post.author?.display_name ?? '친구')} · {relativeDay(post.updated_at)}
          {post.updated_at !== post.shared_at && ' · 고침'}
        </p>
        {more('글에서 할 일', { kind: 'post' })}
      </div>
      {post.question_text && <p className="thread__q serif">{post.question_text}</p>}
      {linkToPost ? (
        <Link to={`/shared/${post.id}`} className="thread__body">
          {post.body}
        </Link>
      ) : (
        <p className="thread__body">{post.body}</p>
      )}

      {tops.length > 0 && (
        <div className="thread__replies">
          {tops.map((r) => (
            <div key={r.id}>
              {replyRow(r, false)}
              {childrenOf(r).map((c) => replyRow(c, true))}
            </div>
          ))}
        </div>
      )}
      <button type="button" className="text-btn thread__add" onClick={() => open({ kind: 'reply', parent: null })}>
        답글 남기기
      </button>
      {error && <p className="share__error">{error}</p>}

      {/* ⋯ : 할 일 고르기 */}
      <Sheet open={menu?.kind === 'post'} title={mine ? '내가 나눈 글' : `${post.author?.display_name ?? '친구'}의 글`} onClose={() => setMenu(null)}>
        <div className="thread__menu">
          <button type="button" onClick={() => open({ kind: 'reply', parent: null })}>
            답글 남기기
          </button>
          {mine && (
            <button type="button" onClick={() => open({ kind: 'edit-post' }, post.body)}>
              글 고치기
            </button>
          )}
          {mine && (
            <button
              type="button"
              className="thread__danger"
              onClick={() => {
                setMenu(null)
                setConfirm({ kind: 'unshare' })
              }}
            >
              거두기 (친구에게서 내리기)
            </button>
          )}
        </div>
      </Sheet>

      <Sheet open={!!menuReply} title={menuReply ? `${nameOf(menuReply)}의 답글` : ''} onClose={() => setMenu(null)}>
        {menuReply && (
          <div className="thread__menu">
            {!menuReply.parent_id && (
              <button type="button" onClick={() => open({ kind: 'reply', parent: menuReply })}>
                이 답글에 답하기
              </button>
            )}
            {menuReply.author_id === me && (
              <button type="button" onClick={() => open({ kind: 'edit-reply', reply: menuReply }, menuReply.body)}>
                고치기
              </button>
            )}
            {(menuReply.author_id === me || mine) && (
              <button
                type="button"
                className="thread__danger"
                onClick={() => {
                  setMenu(null)
                  setConfirm({ kind: 'delete-reply', reply: menuReply })
                }}
              >
                지우기
              </button>
            )}
          </div>
        )}
      </Sheet>

      {/* 쓰기·고치기: 전체 화면 */}
      <EditorPage
        open={!!editor}
        title={
          editor?.kind === 'edit-post'
            ? '글 고치기'
            : editor?.kind === 'edit-reply'
              ? '답글 고치기'
              : editor?.parent
                ? '답글에 답하기'
                : '답글 남기기'
        }
        onClose={() => setEditor(null)}
        saveLabel={editor?.kind === 'reply' ? '남기기' : '고치기'}
        onSave={() => void save()}
        saveDisabled={busy || !text.trim()}
      >
        {editor?.kind === 'reply' && (
          <div className="reply-editor__to">
            {editor.parent ? `${nameOf(editor.parent)}의 답글에` : `${mine ? '내 글' : (post.author?.display_name ?? '친구') + '의 글'}에`}
            <p>{editor.parent ? editor.parent.body : post.body}</p>
          </div>
        )}
        {editor?.kind === 'edit-post' && (
          <p className="reply-editor__to">친구들에게 보이는 글과 이 기기의 내 기록이 함께 바뀌어요.</p>
        )}
        <textarea
          className="reply-editor__text"
          value={text}
          maxLength={editor?.kind === 'edit-post' ? 20000 : 5000}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          placeholder="떠오른 생각을 남겨 보세요"
          aria-label="글"
        />
      </EditorPage>

      {/* 되돌릴 수 없는 일은 한 번 더 묻는다 */}
      <Sheet open={!!confirm} title={confirm?.kind === 'unshare' ? '나눈 글을 거둘까요?' : '이 답글을 지울까요?'} onClose={() => setConfirm(null)}>
        <p className="actions__warn">
          {confirm?.kind === 'unshare'
            ? '친구들에게서 이 글과 달린 답글이 모두 사라져요. 내 기록 원본은 그대로 남아요.'
            : '달린 답글도 함께 사라져요. 되돌릴 수 없어요.'}
        </p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            disabled={busy}
            onClick={async () => {
              const c = confirm
              setConfirm(null)
              if (!c) return
              if (c.kind === 'unshare') {
                if (await run(() => unshare(post.id), '거둬들였어요')) onGone?.()
              } else {
                await run(() => deleteReply(c.reply.id), '답글을 지웠어요')
              }
            }}
          >
            {confirm?.kind === 'unshare' ? '거두기' : '지우기'}
          </button>
        </div>
      </Sheet>
    </article>
  )
}
