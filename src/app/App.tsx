/*
  앱의 뼈대: 화면 이동(라우터) + 하단 탭바 + 쓰기 버튼
  쓰는 화면에서는 탭바·쓰기 버튼을 숨겨 종이에만 집중
  화면이 바뀔 때 끊기지 않도록 (./flow.ts)
  - 안으로 들어가면 오른쪽에서, 뒤로 오면 왼쪽에서 살짝 밀려 들어오고, 탭끼리는 부드럽게 나타남
  - 뒤로 오면 보던 위치로 돌아감
  - 왼쪽 끝을 밀면 뒤로 (홈 화면 앱·아티팩트 안에서)
  - 펜 버튼은 고르는 창 없이 바로 쓰기 화면으로
*/
import { Component, useEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { TabBar, Toast, WriteButton } from '../design/components'
import { usePageMotion, useScrollMemory, useSwipeBack } from './flow'
import { seedOnce } from '../data/db'
import Home from '../screens/today/Home'
import Archive from '../screens/archive/Archive'
import EntryDetail from '../screens/archive/EntryDetail'
import Library from '../screens/library/Library'
import BookDetail from '../screens/library/BookDetail'
import Write from '../screens/write/Write'
import QuoteNew from '../screens/write/QuoteNew'
import Questions from '../screens/today/Questions'
import DesignSystem from '../screens/dev/DesignSystem'
import Settings from '../screens/settings/Settings'
import Friends from '../screens/friends/Friends'
import Invite from '../screens/friends/Invite'
import Shared from '../screens/friends/Shared'
import SharedPost from '../screens/friends/SharedPost'
import Alerts from '../screens/friends/Alerts'
import Privacy from '../screens/friends/Privacy'

const focusRoutes = ['/write', '/quote/new']
const tabRoutes = ['/', '/shared', '/archive', '/library']

function Shell() {
  const location = useLocation()
  const navigate = useNavigate()
  const { pathname } = location
  const focus = focusRoutes.includes(pathname)
  const pageRef = useRef<HTMLDivElement>(null)

  const motion = usePageMotion(location)
  useScrollMemory(location)
  useSwipeBack(pageRef, !tabRoutes.includes(pathname))

  return (
    <>
      <div ref={pageRef} key={location.key} className={`page page--${motion}`}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/entry/:id" element={<EntryDetail />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<BookDetail />} />
          <Route path="/questions" element={<Questions />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/invite/:code" element={<Invite />} />
          <Route path="/shared" element={<Shared />} />
          <Route path="/shared/:id" element={<SharedPost />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/write" element={<Write />} />
          <Route path="/quote/new" element={<QuoteNew />} />
          <Route path="/design" element={<DesignSystem />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </div>
      {!focus && <WriteButton onClick={() => navigate('/write', { state: { kind: 'free' } })} />}
      {!focus && <TabBar />}
      <Toast />
    </>
  )
}

/* 어딘가에서 문제가 나도 빈 화면 대신 무슨 일인지 보여 준다 */
class Guard extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { message: e instanceof Error ? e.message : String(e) }
  }
  render() {
    if (this.state.message === null) return this.props.children
    return (
      <main className="guard">
        <h1 className="serif">화면을 열지 못했어요</h1>
        <p>{this.state.message}</p>
        <p className="guard__hint">
          이 기기의 저장 공간을 쓰지 못할 때 이렇게 됩니다. 브라우저에서 바로 열면 괜찮을 수 있어요.
        </p>
      </main>
    )
  }
}

export default function App() {
  // 처음 켤 때 한 번만 예시를 넣는다 (저장소를 못 쓰는 환경이면 조용히 넘어간다)
  useEffect(() => {
    seedOnce().catch(() => {})
  }, [])

  return (
    <Guard>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </Guard>
  )
}
