/*
  친구와 나누기: Supabase 연결
  - 여기 들어 있는 주소와 publishable 키는 공개해도 되는 값이다.
    누가 무엇을 읽고 쓸 수 있는지는 서버의 보안 규칙(RLS)이 정한다.
  - 관리자용 secret / service_role 키는 절대 앱 코드에 넣지 않는다.
  - 내 기록 원본은 여기로 오지 않는다. '나누기'를 누른 글의 복사본, 답글, 친구 관계만 오간다.
*/
import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

const SUPABASE_URL = 'https://zmivrokyitrzwoawxsae.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_iCIvXmPl_hTDWTix0vmNnw_CxmZn3Mv'

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true },
})

/* 구글로 로그인: 끝나면 지금 보던 화면으로 돌아온다 */
export function signInWithGoogle(backTo = window.location.pathname) {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + backTo },
  })
}

export function signOut() {
  return supabase.auth.signOut()
}

/* 지금 로그인한 사람. undefined = 아직 확인 중, null = 로그인 안 함 */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    let alive = true
    supabase.auth
      .getSession()
      .then(({ data }) => alive && setSession(data.session))
      .catch(() => alive && setSession(null))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])
  return session
}

/* 서버 에러를 사람이 읽을 말로 */
export function friendlyError(e: unknown): string {
  const msg = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return '서버에 닿지 못했어요. 인터넷 연결을 확인해 주세요.'
  return msg
}
