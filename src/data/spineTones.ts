/*
  책등 색
  - 색상 휠에서 색 하나를 고르면, 색 이론에 따라 어울리는 8가지를 뽑아 준다.
    (같은 색의 톤 차이 / 보색 / 이웃색 / 삼각색 / 차분하게)
  - 어두운 원목 위에서 보이도록 채도와 밝기는 일정한 범위 안에서 정한다.
*/

export function hslToHex(h: number, s: number, l: number) {
  const hh = ((h % 360) + 360) % 360
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const f = (n: number) => {
    const k = (n + hh / 30) % 12
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * v)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

export type Tone = { id: string; name: string }

/* 고른 색(각도)에서 어울리는 8가지 */
export function paletteFor(hue: number): Tone[] {
  return [
    { id: hslToHex(hue, 34, 42), name: '고른 색' },
    { id: hslToHex(hue, 38, 30), name: '짙게' },
    { id: hslToHex(hue, 30, 54), name: '옅게' },
    { id: hslToHex(hue, 15, 44), name: '차분하게' },
    { id: hslToHex(hue - 30, 34, 42), name: '이웃 왼쪽' },
    { id: hslToHex(hue + 30, 34, 42), name: '이웃 오른쪽' },
    { id: hslToHex(hue + 120, 32, 41), name: '삼각색' },
    { id: hslToHex(hue + 180, 33, 41), name: '보색' },
  ]
}

/* 고르지 않았을 때: 제목에서 늘 같은 색이 나오게 */
export function autoTone(title: string) {
  let h = 0
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 100000
  return hslToHex((h % 36) * 10, 32, 42)
}

/* 색에서 대략의 각도(휠 위치) 되찾기 */
export function hueOf(hex: string) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex)
  if (!m) return 0
  const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max === min) return 0
  const d = max - min
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return Math.round(((h * 60) % 360 + 360) % 360)
}
