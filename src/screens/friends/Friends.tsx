/*
  친구와 나누기 (/friends) — 설정에서 들어온다
  - 로그인(구글) / 내 이름 / 초대 링크 / 친구 목록 / 로그아웃
  - 혼자 쓰는 동안에는 로그인이 필요 없다. 여기서만 로그인한다.
*/
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, Copy, LogIn, Share2 } from 'lucide-react'
import { Button, Sheet, showToast } from '../../design/components'
import { friendlyError, signInWithGoogle, signOut, useSession } from '../../sharing/client'
import { createInvite, getMyProfile, inviteUrl, listFriends, renameMe, unfriend, useRemote, type Friend } from '../../sharing/api'
import './friends.css'

export default function Friends() {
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
      <h1 className="share__title serif">친구와 나누기</h1>

      {session === undefined && <p className="share__muted">확인하는 중…</p>}
      {session === null && <SignedOut />}
      {me && <SignedIn me={me} />}
    </main>
  )
}

function SignedOut() {
  const [error, setError] = useState('')
  return (
    <>
      <p className="share__lead">
        고른 글만 서로 친구가 된 사람에게 보여 주고, 글 아래에 답글을 주고받을 수 있어요. 내 기록은 지금처럼 이
        기기에만 있고, '나누기'를 누른 글의 복사본만 나가요.
      </p>
      <Button
        onClick={async () => {
          const { error: e } = await signInWithGoogle('/friends')
          if (e) setError(friendlyError(e))
        }}
      >
        <LogIn size={16} strokeWidth={1.5} /> 구글로 로그인
      </Button>
      {error && <p className="share__error">{error}</p>}
      <p className="share__note">AI 주석, 연결, 책 목록, 나누지 않은 기록은 나가지 않아요.</p>
    </>
  )
}

const canShare = typeof navigator !== 'undefined' && 'share' in navigator

function SignedIn({ me }: { me: string }) {
  const profile = useRemote(() => getMyProfile(me), [me])
  const friends = useRemote(() => listFriends(me), [me])
  const [name, setName] = useState('')
  const [invite, setInvite] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [cutting, setCutting] = useState<Friend | null>(null)

  const [nameFrom, setNameFrom] = useState<string | undefined>()
  if (profile.data && nameFrom !== profile.data.display_name) {
    setNameFrom(profile.data.display_name)
    setName(profile.data.display_name)
  }

  const makeInvite = async () => {
    setBusy(true)
    setError('')
    try {
      setInvite(inviteUrl(await createInvite()))
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
    }
  }

  const sendInvite = async () => {
    const text = '사유일기에서 생각을 나눠요. 이 링크로 친구를 맺을 수 있어요 (7일 동안).'
    if (canShare) {
      try {
        await navigator.share({ title: '사유일기 초대', text, url: invite })
        return
      } catch {
        /* 취소하면 복사로 넘어가지 않고 그대로 둔다 */
        return
      }
    }
    try {
      await navigator.clipboard.writeText(invite)
      showToast('링크를 복사했어요')
    } catch {
      showToast('링크를 길게 눌러 복사해 주세요')
    }
  }

  return (
    <>
      <section className="share__block">
        <h2 className="eyebrow">친구에게 보이는 내 이름</h2>
        <form
          className="share__name"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!name.trim()) return
            try {
              await renameMe(me, name)
              showToast('이름을 바꿨어요')
            } catch (err) {
              setError(friendlyError(err))
            }
          }}
        >
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="내 이름" />
          <Button variant="secondary" type="submit" disabled={!name.trim() || name === profile.data?.display_name}>
            저장
          </Button>
        </form>
      </section>

      <section className="share__block">
        <h2 className="eyebrow">친구 초대</h2>
        {invite ? (
          <>
            <p className="invite-link">{invite}</p>
            <div className="invite-link__row">
              <Button onClick={() => void sendInvite()}>
                {canShare ? <Share2 size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
                {canShare ? ' 보내기' : ' 복사하기'}
              </Button>
            </div>
          </>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => void makeInvite()}>
            초대 링크 만들기
          </Button>
        )}
        <p className="share__note">링크 하나를 7일 동안 최대 20명이 쓸 수 있어요. 단체방에 올려도 돼요. 열고 로그인한 사람과 서로 친구가 돼요.</p>
      </section>

      <section className="share__block">
        <h2 className="eyebrow">친구</h2>
        {friends.loading && !friends.data && <p className="share__muted">불러오는 중…</p>}
        {friends.data && friends.data.length === 0 && <p className="share__muted">아직 친구가 없어요.</p>}
        {friends.data && friends.data.length > 0 && (
          <ul className="friend-list">
            {friends.data.map((f) => (
              <li key={f.id}>
                <span>
                  {f.display_name ?? '이름 없음'}
                  <small>{new Date(f.since).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}부터</small>
                </span>
                <button type="button" className="text-btn" onClick={() => setCutting(f)}>
                  끊기
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link to="/shared" className="text-btn text-btn--accent" style={{ marginTop: 'var(--space-4)' }}>
          나눈 생각 보러 가기
        </Link>
      </section>

      {(error || !!profile.error || !!friends.error) && (
        <p className="share__error">{error || friendlyError(profile.error || friends.error)}</p>
      )}

      <section className="share__block">
        <button
          type="button"
          className="text-btn"
          onClick={async () => {
            await signOut()
            showToast('로그아웃했어요')
          }}
        >
          로그아웃
        </button>
        <p className="share__note">로그아웃해도 이 기기의 기록은 그대로예요.</p>
      </section>

      <Sheet open={!!cutting} title="친구를 끊을까요?" onClose={() => setCutting(null)}>
        <p className="actions__warn">서로의 나눈 글이 더 이상 보이지 않아요. 다시 친구가 되려면 초대 링크가 필요해요.</p>
        <div className="actions__row">
          <Button variant="secondary" onClick={() => setCutting(null)}>
            그만두기
          </Button>
          <button
            type="button"
            className="settings__danger"
            onClick={async () => {
              const f = cutting
              setCutting(null)
              if (!f) return
              try {
                await unfriend(me, f.id)
                friends.reload()
                showToast('친구를 끊었어요')
              } catch (e) {
                setError(friendlyError(e))
              }
            }}
          >
            끊기
          </button>
        </div>
      </Sheet>
    </>
  )
}
