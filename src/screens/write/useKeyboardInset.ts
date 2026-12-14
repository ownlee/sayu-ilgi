/*
  아이폰에서 키보드가 올라오면 그 높이만큼 값을 돌려줌
  → 아래 '저장' 막대를 키보드 바로 위에 붙이는 데 사용
*/
import { useEffect, useState } from 'react'

export function useKeyboardInset() {
  const [inset, setInset] = useState(0)

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => {
      const hidden = window.innerHeight - vv.height - vv.offsetTop
      setInset(hidden > 80 ? hidden : 0) // 80px 이하는 주소창 변화로 보고 무시
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  return inset
}
