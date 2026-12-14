/*
  디자인 시스템 확인 화면
  공통 부품이 실제로 어떻게 보이는지 한 화면에서 검토하기 위한 임시 화면입니다.
  홈 화면을 만들면 이 화면은 '/design' 주소로 옮깁니다.
*/
import { useState } from 'react'
import { Feather, ListTree, MessagesSquare } from 'lucide-react'
import { Annotation, Button, Card, Choice, Quote, Tag } from '../../design/components'
import type { AiMode } from '../../data/types'
import './design-system.css'

const accents = [
  { id: 'blue', label: '뮤트 블루', color: '#4f6a80' },
  { id: 'olive', label: '올리브', color: '#66693c' },
  { id: 'burgundy', label: '버건디', color: '#7a3b3f' },
  { id: 'clay', label: '클레이', color: '#a15d3d' },
]

const swatches = [
  ['--paper', '종이'],
  ['--paper-raised', '카드'],
  ['--paper-sunk', '입력칸'],
  ['--line', '선'],
  ['--ink', '잉크'],
  ['--ink-2', '보조 글'],
  ['--ink-3', '힌트'],
  ['--accent', '포인트'],
]

const aiModes: { id: AiMode; title: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'solo', title: '혼자 쓰기', desc: 'AI에 글을 보내지 않아요', icon: <Feather size={18} strokeWidth={1.5} /> },
  { id: 'together', title: '함께 생각하기', desc: '다른 관점과 이어지는 질문을 남겨요', icon: <MessagesSquare size={18} strokeWidth={1.5} /> },
  { id: 'organize', title: '생각 정리하기', desc: '흐름과 발견한 점을 정리해 줘요', icon: <ListTree size={18} strokeWidth={1.5} /> },
]

export default function DesignSystem() {
  const [accent, setAccent] = useState('blue')
  const [mode, setMode] = useState<AiMode>('solo')
  const [text, setText] = useState('')

  const pickAccent = (id: string) => {
    setAccent(id)
    if (id === 'blue') delete document.documentElement.dataset.accent
    else document.documentElement.dataset.accent = id
  }

  return (
    <main className="ds">
      <header className="ds__header">
        <p className="ds__eyebrow">사유일기 · 디자인 시스템 v0.1</p>
        <h1 className="ds__title">읽고, 기록하고, 사유하다</h1>
        <p className="ds__lead">공통 부품을 모아 둔 확인용 화면이에요. 주소 /design 에서 볼 수 있어요.</p>
      </header>

      <section className="ds__section">
        <h2 className="ds__h2">포인트 색</h2>
        <div className="ds__accents" role="radiogroup" aria-label="포인트 색">
          {accents.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={accent === a.id}
              className="ds__accent"
              onClick={() => pickAccent(a.id)}
            >
              <span className="ds__dot" style={{ background: a.color }} />
              {a.label}
            </button>
          ))}
        </div>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">색</h2>
        <div className="ds__swatches">
          {swatches.map(([v, name]) => (
            <div key={v} className="ds__swatch">
              <span className="ds__chip" style={{ background: `var(${v})` }} />
              <span className="ds__swatch-name">{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">글자</h2>
        <div className="ds__type">
          <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, lineHeight: 1.3 }}>화면 제목 28</p>
          <p className="serif" style={{ fontSize: 'var(--text-xl)', lineHeight: 1.5 }}>요즘 나를 가장 오래 붙잡는 생각은? (질문 22, 세리프)</p>
          <p style={{ fontSize: 'var(--text-lg)', fontWeight: 500 }}>카드 제목 18</p>
          <p>본문 16 — 아직 정리되지 않은 생각도 편하게 머물 수 있는 공간.</p>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-2)' }}>보조 설명 14</p>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)' }}>날짜·라벨 12 · 12월 1일 화요일</p>
        </div>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">버튼 · 태그</h2>
        <div className="ds__row">
          <Button>이 질문으로 쓰기</Button>
          <Button variant="secondary">다른 질문</Button>
          <Button variant="quiet">오늘은 건너뛰기</Button>
        </div>
        <div className="ds__row">
          <Tag accent>자기 탐구</Tag>
          <Tag>자유 기록</Tag>
          <Tag>문장</Tag>
          <Tag>주석 1</Tag>
        </div>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">카드</h2>
        <Card eyebrow="오늘의 질문 · 자기 탐구">
          <p className="serif" style={{ fontSize: 'var(--text-xl)', lineHeight: 1.5 }}>
            요즘 나를 가장 오래 붙잡는 생각은 무엇인가요?
          </p>
          <div className="ds__row" style={{ marginTop: 'var(--space-5)' }}>
            <Button>이 질문으로 쓰기</Button>
            <Button variant="quiet">다른 질문</Button>
          </div>
        </Card>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">문장 · AI 주석</h2>
        <Card eyebrow="12월 1일 · 질문에 답한 기록">
          <p>
            일이 끝나도 머릿속에서 계속 그날을 다시 재생한다. 잘한 것보다 놓친 장면이 더 오래 남는 건 왜일까.
          </p>
          <Annotation label="함께 생각하기 · 주석">
            놓친 장면이 오래 남는다는 건, 그만큼 그 장면을 아낀다는 뜻일 수도 있어요. 오늘 다시 재생된 장면 중 하나를
            골라, 그때 내가 정말 바랐던 건 무엇이었는지 적어 보면 어떨까요?
          </Annotation>
        </Card>
        <div style={{ height: 'var(--space-4)' }} />
        <Card flat>
          <Quote source="책 없이 저장한 문장 · 12쪽">우리는 같은 강물에 두 번 발을 담글 수 없다.</Quote>
        </Card>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">입력칸</h2>
        <textarea
          className="field"
          rows={3}
          placeholder="지금 떠오르는 생각을 한 줄로…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-3)', marginTop: 'var(--space-2)' }}>
          혼자 쓰기 · AI에 보내지 않아요
        </p>
      </section>

      <section className="ds__section">
        <h2 className="ds__h2">고르기 (시트 안에서 사용)</h2>
        <div className="choice-list">
          {aiModes.map((m) => (
            <Choice
              key={m.id}
              selected={mode === m.id}
              title={m.title}
              description={m.desc}
              icon={m.icon}
              onSelect={() => setMode(m.id)}
            />
          ))}
        </div>
      </section>
    </main>
  )
}
