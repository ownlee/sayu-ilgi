/*
  나눈 글 한 묶음: 글 + 그 아래 답글 전부
  - 글과 답글 옆 ⋯ 를 누르면 할 수 있는 일(답글 달기·고치기·지우기·거두기)을 고르는 시트가 뜬다
  - 쓰거나 고치는 곳은 전체 화면 (EditorPage)
  - 목록(/shared)과 글 보기(/shared/:id)가 같은 부품을 쓴다
*/
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { Button, EditorPage, Sheet, showToast } from '../../design/components'
import { relativeDay } from '../../data/sample'
import { friendlyError } from '../../sharing/client'
import { addReply, deleteReply, editMyPost, unshare, updateReply, type Reply, type SharedPost } from '../../sharing/api'
import './friends.css'

type Menu = { kind: 'post' } | { kind: 'reply'; reply: Reply }
type Editor = { kind: 'reply'; parent: Reply | null } | { kind: 'edit-post' } | { kind: 'edit-reply'; reply: Reply }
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
  const [showAll, setShowAll] = useState(false)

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
            <Who id={r.author_id} name={nameOf(r)} me={r.author_id === me} small />
            <span className="reply__name">{nameOf(r)}</span> · {relativeDay(r.created_at)}
          </p>
          {(canEdit || canDelete || canAnswer) && more('답글에서 할 일', { kind: 'reply', reply: r })}
        </div>
        <ReplyBody text={r.body} />
      </div>
    )
  }

  const menuReply = menu?.kind === 'reply' ? menu.reply : null
  // 목록에서는 최근 답글 3개만, 나머지는 '이전 답글 N개 보기'로 펼침. 글 하나 보기에서는 모두
  const hidden = linkToPost && !showAll ? Math.max(0, tops.length - 3) : 0

  return (
    <article className={mine ? 'thread thread--mine' : 'thread'}>
      <div className="thread__head">
        <div className="thread__who">
          <Who id={post.author_id} name={mine ? '나' : (post.author?.display_name ?? '친구')} me={mine} />
          <span className="thread__name">{mine ? '나' : (post.author?.display_name ?? '친구')}</span>
          <span className="thread__meta">
            {relativeDay(post.updated_at)}
            {post.updated_at !== post.shared_at && ' · 고침'}
          </span>
          {fresh && <span className="shared-card__dot" aria-label="새 답글" />}
        </div>
        {more('글에서 할 일', { kind: 'post' })}
      </div>
      {post.question_text && <p className="thread__q serif">{post.question_text}</p>}
      {post.quote_text && (
        <figure className="thread__quote">
          <blockquote className="serif">{post.quote_text}</blockquote>
          {(post.book_title || post.page) && (
            <figcaption>
              {post.book_title && `『${post.book_title}』`}
              {post.book_author && ` ${post.book_author}`}
              {post.page && ` · ${post.page}쪽`}
            </figcaption>
          )}
        </figure>
      )}
      {post.body &&
        (linkToPost ? (
          <Link to={`/shared/${post.id}`} className="thread__body">
            {post.body}
          </Link>
        ) : (
          <p className="thread__body">{post.body}</p>
        ))}

      <div className="thread__foot">
        {tops.length > 0 && (
          <div className="thread__replies">
            {hidden > 0 && (
              <button type="button" className="thread__older" onClick={() => setShowAll(true)}>
                이전 답글 {hidden}개 보기
              </button>
            )}
            {tops.slice(hidden).map((r) => (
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
      </div>
      {error && <p className="share__error">{error}</p>}

      {/* ⋯ : 할 일 고르기 */}
      <Sheet
        open={menu?.kind === 'post'}
        title={mine ? '내가 나눈 글' : `${post.author?.display_name ?? '친구'}의 글`}
        onClose={() => setMenu(null)}
      >
        <div className="thread__menu">
          <button type="button" onClick={() => open({ kind: 'reply', parent: null })}>
            답글 남기기
          </button>
          {mine && (
            <button type="button" onClick={() => open({ kind: 'edit-post' }, post.body)}>
              {post.quote_text ? '내 생각 고치기' : '글 고치기'}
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
            {editor.parent
              ? `${nameOf(editor.parent)}의 답글에`
              : `${mine ? '내 글' : (post.author?.display_name ?? '친구') + '의 글'}에`}
            <p>{editor.parent ? editor.parent.body : post.body || post.quote_text}</p>
          </div>
        )}
        {editor?.kind === 'edit-post' && (
          <p className="reply-editor__to">
            {post.quote_text ? '문장에 붙인 내 생각을 고쳐요. ' : ''}친구들에게 보이는 글과 이 기기의 내 기록이 함께
            바뀌어요.
          </p>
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
      <Sheet
        open={!!confirm}
        title={confirm?.kind === 'unshare' ? '나눈 글을 거둘까요?' : '이 답글을 지울까요?'}
        onClose={() => setConfirm(null)}
      >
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

/* 답글 본문: 5줄이 넘으면 접고 '더 보기' */
function ReplyBody({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && !open) setLong(el.scrollHeight > el.clientHeight + 2)
  }, [text, open])
  return (
    <>
      <p ref={ref} className={open ? 'reply__body' : 'reply__body reply__body--folded'}>
        {text}
      </p>
      {(long || open) && (
        <button type="button" className="reply__fold" onClick={() => setOpen(!open)}>
          {open ? '접기' : '더 보기'}
        </button>
      )}
    </>
  )
}

/* 누가 쓴 글인지: 이름 첫 글자 동그라미. 친구마다 정해진 색(사람 id로 고름), 나는 테두리만 */
const WHO_COLORS = 5
export function whoColor(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % WHO_COLORS
}
export function Who({ id, name, me, small }: { id: string; name: string; me?: boolean; small?: boolean }) {
  const cls = ['who', me ? 'who--me' : `who--${whoColor(id)}`, small ? 'who--small' : ''].join(' ')
  return (
    <span className={cls} aria-hidden="true">
      {me ? '나' : name.trim().charAt(0) || '?'}
    </span>
  )
}
