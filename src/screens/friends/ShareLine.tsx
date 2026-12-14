/*
  '친구와 나누기' 줄 — 기록 상세, 문장 고치기 화면 아래에 붙는다
  - 로그인 안 했으면: 친구와 나누기 화면으로
  - 아직 안 나눴으면: 미리보기 확인 시트 → 나누기 (복사본만 나간다) → 그 자리에 머물고 토스트의 '나눔 보기'로 이동
  - 문장은 '문장 + 내 생각' / '문장만' 을 고른다
  - 나눴으면: 답글 수 + 보러 가기 / 다시 나누기 / 거두기
*/
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Sheet, showToast } from '../../design/components'
import { friendlyError, useSession } from '../../sharing/client'
import { getMySharedFor, share, unshare, useRemote, type SharePayload } from '../../sharing/api'
import './friends.css'

type Props = {
  localId: string
  preview: string // 확인 시트에 보여 줄 글
  updatedAt?: string // 나눈 뒤 고쳤는지 알려 주려고
  build: (withThought: boolean) => Promise<SharePayload>
  what?: string // '글' | '문장'
  thought?: string // 문장에 단 내 생각. 있으면 '내 생각도 함께' 스위치를 보여 준다
}

export default function ShareLine(props: Props) {
  const navigate = useNavigate()
  const session = useSession()
  const me = session?.user.id

  if (session === undefined) return null
  if (!me)
    return (
      <section className="share-line">
        <button type="button" className="text-btn" onClick={() => navigate('/friends')}>
          친구와 나누기
        </button>
      </section>
    )
  return <Signed me={me} {...props} />
}

function Signed({ me, localId, preview, updatedAt, build, what = '글', thought }: Props & { me: string }) {
  const navigate = useNavigate()
  const shared = useRemote(() => getMySharedFor(me, localId), [me, localId])
  const [asking, setAsking] = useState<'share' | 'unshare' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const post = shared.data
  const hasThought = !!thought?.trim()
  // 다시 나눌 때는 지난번 선택(생각을 함께 나눴는지)을 따른다
  const [withThought, setWithThought] = useState(true)
  const openShare = () => {
    setWithThought(post ? !!post.body : true)
    setAsking('share')
  }

  const doShare = async () => {
    setBusy(true)
    setError('')
    try {
      await share(me, await build(hasThought && withThought))
      setAsking(null)
      shared.reload()
      // 이 화면에 그대로 머물고, 토스트의 버튼으로 나눔 화면에 갈 수 있다
      showToast(post ? '다시 나눴어요' : '친구들과 나눴어요', { label: '나눔 보기', onClick: () => navigate('/shared') })
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }
  const doUnshare = async () => {
    if (!post) return
    setBusy(true)
    try {
      await unshare(post.id)
      setAsking(null)
      shared.reload()
      showToast('거둬들였어요')
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }

  const changed = post && updatedAt && updatedAt > post.updated_at

  return (
    <section className="share-line">
      {shared.loading && !shared.data && !shared.error ? null : post ? (
        <>
          <p className="share-line__state">
            <Link to={`/shared/${post.id}`}>
              친구 공개 · 답글 {post.replies.length}
            </Link>
            {changed && ' · 나눈 뒤 고친 내용이 있어요'}
          </p>
          <div className="share-line__row">
            <button type="button" className="text-btn" onClick={openShare}>
              다시 나누기
            </button>
            <button type="button" className="text-btn" onClick={() => setAsking('unshare')}>
              거두기
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="text-btn" onClick={openShare} disabled={!!shared.error}>
          친구와 나누기
        </button>
      )}
      {(error || !!shared.error) && <p className="share__error">{error || friendlyError(shared.error)}</p>}

      <Sheet open={asking === 'share'} title={post ? '지금 내용으로 다시 나눌까요?' : '친구들과 나눌까요?'} onClose={() => setAsking(null)}>
        <p className="actions__warn">
          서로 친구가 된 사람에게 이 {what}의 복사본이 보여요.{what === '문장' ? ' 책 제목·저자·쪽도 함께 보여요.' : ' AI 주석과 이어 둔 연결은 나가지 않아요.'}
        </p>
        <p className="share-preview">
          {preview}
          {hasThought && withThought && <span className="share-preview__thought">{thought}</span>}
        </p>
        {hasThought && (
          <div className="share-pick" role="radiogroup" aria-label="무엇을 나눌까요">
            <button type="button" role="radio" aria-checked={withThought} className="chip" onClick={() => setWithThought(true)}>
              문장 + 내 생각
            </button>
            <button type="button" role="radio" aria-checked={!withThought} className="chip" onClick={() => setWithThought(false)}>
              문장만
            </button>
          </div>
        )}
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setAsking(null)}>
            그만두기
          </Button>
          <Button disabled={busy} onClick={() => void doShare()}>
            {post ? '다시 나누기' : '나누기'}
          </Button>
        </div>
      </Sheet>

      <Sheet open={asking === 'unshare'} title="나눈 것을 거둘까요?" onClose={() => setAsking(null)}>
        <p className="actions__warn">친구들에게서 이 {what}과 달린 답글이 모두 사라져요. 내 원본은 그대로 남아요.</p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setAsking(null)}>
            그만두기
          </Button>
          <button type="button" className="settings__danger" disabled={busy} onClick={() => void doUnshare()}>
            거두기
          </button>
        </div>
      </Sheet>
    </section>
  )
}
