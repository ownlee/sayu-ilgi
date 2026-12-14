/*
  초대 링크로 들어온 화면 (/invite/:code)
  로그인 → 누가 초대했는지 확인 → 친구 맺기
*/
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, LogIn } from 'lucide-react'
import { Button, showToast } from '../../design/components'
import { friendlyError, signInWithGoogle, useSession } from '../../sharing/client'
import { acceptInvite, invitePreview, useRemote } from '../../sharing/api'
import './friends.css'

export default function Invite() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const session = useSession()

  return (
    <main className="share">
      <header className="share__top">
        <button type="button" className="share__back" aria-label="뒤로" onClick={() => navigate('/')}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>
      <h1 className="share__title serif">친구 초대</h1>
      {session === undefined && <p className="share__muted">확인하는 중…</p>}
      {session === null && (
        <>
          <p className="share__lead">
            사유일기에서 생각을 나누자는 초대예요. 구글로 로그인하면 누가 초대했는지 보고 친구를 맺을 수 있어요.
          </p>
          <Button onClick={() => void signInWithGoogle(`/invite/${code}`)}>
            <LogIn size={16} strokeWidth={1.5} /> 구글로 로그인
          </Button>
          <p className="share__note">로그인해도 내 기록은 이 기기에만 있어요. 내가 고른 글만 친구에게 보여요.</p>
        </>
      )}
      {session && <Accept code={code} />}
    </main>
  )
}

function Accept({ code }: { code: string }) {
  const navigate = useNavigate()
  const preview = useRemote(() => invitePreview(code), [code])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (preview.loading) return <p className="share__muted">초대를 확인하는 중…</p>
  if (preview.error) return <p className="share__error">{friendlyError(preview.error)}</p>
  if (!preview.data)
    return <p className="share__lead">기간이 지났거나 인원이 다 찬 링크예요. 친구에게 새 링크를 부탁해 주세요.</p>

  return (
    <>
      <p className="share__lead">
        <strong>{preview.data}</strong>님이 초대했어요. 친구를 맺으면 서로 나눈 글을 보고 답글을 남길 수 있어요.
      </p>
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await acceptInvite(code)
            showToast('친구가 됐어요')
            navigate('/shared', { replace: true })
          } catch (e) {
            setError(friendlyError(e))
            setBusy(false)
          }
        }}
      >
        친구 맺기
      </Button>
      {error && <p className="share__error">{error}</p>}
    </>
  )
}
