/*
  숨긴 책 비밀번호 — 네 자리 숫자
  기기 안 기록 자체를 잠그지는 못한다. 무심코 열어 보는 것을 막는 정도라고 분명히 알린다.
*/
import { useEffect, useState } from 'react'
import { EditorPage } from '../../design/components'

export default function CodeSheet({
  open,
  mode,
  onClose,
  onSubmit,
}: {
  open: boolean
  mode: 'set' | 'enter'
  onClose: () => void
  onSubmit: (code: string) => Promise<boolean>
}) {
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)

  useEffect(() => {
    if (open) {
      setCode('')
      setWrong(false)
    }
  }, [open])

  const submit = async () => {
    if (code.length !== 4) return
    const ok = await onSubmit(code)
    if (!ok) {
      setWrong(true)
      setCode('')
    }
  }

  return (
    <EditorPage
      open={open}
      title={mode === 'set' ? '숨긴 책 비밀번호 정하기' : '비밀번호'}
      onClose={onClose}
      onSave={() => void submit()}
      saveDisabled={code.length !== 4}
      saveLabel={mode === 'set' ? '정하기' : '열기'}
    >
      <input
        className="field code__input"
        inputMode="numeric"
        maxLength={4}
        autoFocus
        value={code}
        onChange={(e) => {
          setCode(e.target.value.replace(/\D/g, '').slice(0, 4))
          setWrong(false)
        }}
        onKeyDown={(e) => e.key === 'Enter' && void submit()}
        placeholder="••••"
        aria-label="네 자리 숫자"
      />
      {wrong && <p className="code__wrong">비밀번호가 달라요</p>}
      {mode === 'set' && (
        <p className="code__note">
          기기에 저장된 기록 자체를 잠그지는 못해요. 다른 사람이 무심코 열어 보는 걸 막는 정도예요. 잊어버리면
          설정에서 다시 정할 수 있어요.
        </p>
      )}
    </EditorPage>
  )
}
