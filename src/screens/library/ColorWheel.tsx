/*
  색상 휠 — 둥근 띠를 눌러 색을 고른다 (끌어서도 됨)
*/
import { useRef } from 'react'

export default function ColorWheel({ hue, onHue }: { hue: number; onHue: (h: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)

  const pick = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    // 위쪽(12시)을 0도로 두고 시계 방향
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    onHue(Math.round(((deg % 360) + 360) % 360))
  }

  return (
    <div
      ref={ref}
      className="wheel"
      role="slider"
      aria-label="색 고르기"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={hue}
      tabIndex={0}
      onPointerDown={(e) => {
        ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
        pick(e)
      }}
      onPointerMove={(e) => e.buttons === 1 && pick(e)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') onHue((hue + 350) % 360)
        if (e.key === 'ArrowRight') onHue((hue + 10) % 360)
      }}
    >
      <span className="wheel__hole" />
      <span
        className="wheel__pin"
        style={{ transform: `rotate(${hue}deg) translateY(-54px)` }}
        aria-hidden
      />
    </div>
  )
}
