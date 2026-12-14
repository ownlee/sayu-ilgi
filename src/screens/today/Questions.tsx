/*
  주제별 질문 둘러보기 (/questions)
  - 기본 질문 60개 (주제마다 10개)
  - 내가 직접 넣은 질문도 같이 보임 (위쪽에, '내 질문' 표시)
*/
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Plus, X } from 'lucide-react'
import { questions } from '../../data/seed/questions'
import { useMyQuestions } from '../../data/useData'
import { addMyQuestion, deleteMyQuestion } from '../../data/db'
import { EditorPage } from '../../design/components'
import type { QuestionCategory } from '../../data/types'
import './home.css'

const categories: QuestionCategory[] = [
  '자기 탐구',
  '감정과 관계',
  '철학적 사유',
  '자유로운 글쓰기',
  '사고 실험과 상상',
  '성장과 변화',
]

export default function Questions() {
  const navigate = useNavigate()
  const mine = useMyQuestions()
  const [picked, setPicked] = useState<QuestionCategory | null>(null)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [cat, setCat] = useState<QuestionCategory>('자기 탐구')

  const mineIds = new Set(mine.map((q) => q.id))
  const all = [...mine, ...questions]
  const list = picked ? all.filter((q) => q.category === picked) : all

  const add = async () => {
    if (!text.trim()) return
    await addMyQuestion(cat, text)
    setText('')
    setAdding(false)
    setPicked(null)
  }

  return (
    <main className="home questions">
      <header className="home__top">
        <button type="button" className="home__lock questions__back" aria-label="뒤로" onClick={() => navigate(-1)}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>
      <h1 className="questions__title serif">주제별 질문</h1>

      <div className="questions__chips">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={picked === c}
            onClick={() => setPicked(picked === c ? null : c)}
          >
            {c}
          </button>
        ))}
      </div>

      <button type="button" className="text-btn questions__add" onClick={() => setAdding(true)}>
        <Plus size={15} strokeWidth={1.5} /> 질문 직접 넣기
      </button>

      <ul className="questions__list">
        {list.map((q) => (
          <li key={q.id} className="questions__row">
            <button
              type="button"
              className="questions__item"
              onClick={() => navigate('/write', { state: { kind: 'question', ai: false, questionText: q.text } })}
            >
              <span className="questions__meta">
                {!picked && <span className="questions__cat">{q.category}</span>}
                {mineIds.has(q.id) && <span className="questions__mine">내 질문</span>}
              </span>
              <span className="questions__text serif">{q.text}</span>
            </button>
            {mineIds.has(q.id) && (
              <button
                type="button"
                className="questions__del"
                aria-label="내 질문 지우기"
                onClick={() => void deleteMyQuestion(q.id)}
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            )}
          </li>
        ))}
      </ul>

      <EditorPage
        open={adding}
        title="질문 직접 넣기"
        onClose={() => setAdding(false)}
        onSave={() => void add()}
        saveDisabled={!text.trim()}
        saveLabel="넣기"
      >
        <textarea
          className="editor-field questions__field serif"
          rows={4}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="스스로에게 묻고 싶은 것을 적어 보세요"
          aria-label="질문"
        />
        <span className="editor-label">어떤 갈래의 질문인가요</span>
        <div className="questions__chips questions__chips--sheet">
          {categories.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      </EditorPage>
    </main>
  )
}
