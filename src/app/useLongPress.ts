/*
  꾹 누르기 (0.5초). 손가락이 움직이면(스크롤) 취소.
  꾹 눌러 시작한 그 손길이 뒤이은 '누르기'(링크 열기)로 이어지지 않게 clickCapture도 함께 돌려준다.
*/
import { useRef } from 'react'

export function useLongPress(onLong: (id: string) => void, ms = 500) {
  const timer = useRef<number | null>(null)
  const fired = useRef(false)
  const cancel = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = null
  }
  return (id: string, enabled = true) =>
    enabled
      ? {
          onPointerDown: () => {
            fired.current = false
            cancel()
            timer.current = window.setTimeout(() => {
              fired.current = true
              navigator.vibrate?.(10)
              onLong(id)
            }, ms)
          },
          onPointerUp: cancel,
          onPointerLeave: cancel,
          onPointerCancel: cancel,
          onPointerMove: (e: React.PointerEvent) => {
            if (Math.abs(e.movementX) > 2 || Math.abs(e.movementY) > 2) cancel()
          },
          onClickCapture: (e: React.MouseEvent) => {
            if (fired.current) {
              e.preventDefault()
              e.stopPropagation()
              fired.current = false
            }
          },
          onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        }
      : {}
}
