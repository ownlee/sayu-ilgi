/*
  화면 사이의 흐름을 부드럽게 하는 도구 세 가지
  1) usePageMotion: 이번 이동이 '들어가기 / 뒤로 / 탭 바꾸기' 중 무엇인지 알려 줌 (움직임은 base.css의 .page--*)
  2) useScrollMemory: 화면마다 보던 위치를 기억했다가, 뒤로 오면 그 자리로
  3) useSwipeBack: 왼쪽 끝에서 오른쪽으로 밀면 뒤로 (손가락을 따라 화면이 움직임)
*/
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useNavigate, useNavigationType, type Location } from 'react-router-dom'

const TABS = ['/', '/shared', '/archive', '/library']
export type Motion = 'none' | 'forward' | 'back' | 'fade'

export function usePageMotion(location: Location): Motion {
  const navType = useNavigationType()
  const prev = useRef<{ key: string; path: string } | null>(null)
  const result = useRef<{ key: string; motion: Motion }>({ key: '', motion: 'none' })

  if (result.current.key !== location.key) {
    const from = prev.current?.path
    let motion: Motion = 'none'
    if (from !== undefined) {
      if (TABS.includes(from) && TABS.includes(location.pathname)) motion = 'fade'
      else if (navType === 'POP') motion = 'back'
      else if (navType === 'REPLACE') motion = 'fade'
      else motion = 'forward'
    }
    // 밀어서 뒤로 온 경우: 손가락으로 이미 넘겼으니 움직임 없이 바로
    if (document.body.dataset.swiped) {
      motion = 'none'
      delete document.body.dataset.swiped
    }
    result.current = { key: location.key, motion }
    prev.current = { key: location.key, path: location.pathname }
  }
  return result.current.motion
}

/* 보던 위치 기억: 스크롤할 때마다 지금 화면의 위치를 적어 두고, 뒤로 오면 되살림 */
const positions = new Map<string, number>()
let currentKey = '' // 화면이 바뀐 직후 늦게 오는 스크롤 신호가 이전 화면 기록을 덮지 않게

export function useScrollMemory(location: Location) {
  const navType = useNavigationType()

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  useEffect(() => {
    const key = location.key
    const onScroll = () => {
      if (key === currentKey) positions.set(key, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.key])

  useLayoutEffect(() => {
    currentKey = location.key
    const target = navType === 'POP' ? (positions.get(location.key) ?? 0) : 0
    window.scrollTo(0, target)
    if (!target) return
    // 목록이 늦게 채워지면 한 번에 못 내려가므로, 잠깐 동안 다시 시도
    let tries = 0
    let raf = 0
    const again = () => {
      if (Math.abs(window.scrollY - target) < 2 || tries++ > 30) return
      window.scrollTo(0, target)
      raf = requestAnimationFrame(again)
    }
    raf = requestAnimationFrame(again)
    return () => cancelAnimationFrame(raf)
  }, [location.key, navType])
}

/* 왼쪽 끝에서 밀어 뒤로 가기
   사파리 브라우저에서는 사파리가 이미 해 주므로, 홈 화면 앱이나 아티팩트(액자) 안에서만 켬 */
const ownSwipe = (() => {
  if (typeof window === 'undefined') return false
  const standalone =
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches
  let framed = false
  try {
    framed = window.self !== window.top
  } catch {
    framed = true
  }
  return standalone || framed
})()

export function useSwipeBack(pageRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
  const navigate = useNavigate()

  useEffect(() => {
    if (!ownSwipe || !enabled) return
    let startX = 0
    let startY = 0
    let dx = 0
    let active = false
    let decided = false

    const page = () => pageRef.current
    const canGoBack = () => ((history.state as { idx?: number } | null)?.idx ?? 0) > 0

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0]
      if (e.touches.length !== 1 || t.clientX > 24 || !canGoBack()) return
      if (document.body.dataset.editor) return // 전체 화면 쓰기 중에는 끔
      startX = t.clientX
      startY = t.clientY
      dx = 0
      active = true
      decided = false
    }
    const onMove = (e: TouchEvent) => {
      if (!active) return
      const t = e.touches[0]
      const mx = t.clientX - startX
      const my = t.clientY - startY
      if (!decided) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return
        decided = true
        if (Math.abs(my) > Math.abs(mx) || mx < 0) {
          active = false // 세로로 움직이면 평소 스크롤
          return
        }
      }
      dx = Math.max(0, mx)
      const el = page()
      if (el) {
        el.style.transition = 'none'
        el.style.transform = `translateX(${dx}px)`
        el.style.boxShadow = '-12px 0 24px rgba(60, 48, 30, 0.08)'
      }
    }
    const onEnd = () => {
      if (!active) return
      active = false
      const el = page()
      if (!el) return
      const done = dx > Math.min(110, window.innerWidth * 0.3)
      el.style.transition = 'transform 200ms cubic-bezier(0.2, 0.7, 0.2, 1)'
      el.style.transform = done ? `translateX(${window.innerWidth}px)` : 'translateX(0)'
      window.setTimeout(() => {
        if (done) {
          document.body.dataset.swiped = '1' // 다음 화면은 움직임 없이 바로
          navigate(-1)
        } else if (el) {
          el.style.transition = ''
          el.style.transform = ''
          el.style.boxShadow = ''
        }
      }, 200)
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onEnd)
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [enabled, navigate, pageRef])
}
