/*
  사유일기가 저장하는 정보의 모양
  (01-사용자흐름-정보구조 문서의 '데이터 구조'를 코드로 옮긴 것)
  실제 저장은 이 기기 안(IndexedDB)에만 합니다. (db.ts)
*/

export type QuestionCategory =
  | '자기 탐구'
  | '감정과 관계'
  | '철학적 사유'
  | '자유로운 글쓰기'
  | '사고 실험과 상상'
  | '성장과 변화'

export type AiMode = 'solo' | 'together' | 'organize' // 혼자 쓰기 · 함께 생각하기 · 생각 정리하기

export type EntryKind = 'free' | 'question' | 'quote-note' // 자유 기록 · 질문에 답한 기록 · 문장에 붙인 생각

export interface Entry {
  id: string
  kind: EntryKind
  body: string
  aiMode: AiMode
  questionId?: string
  questionText?: string // 질문은 바뀔 수 있으니 그때 본 문장을 함께 남김
  category?: QuestionCategory
  quoteId?: string
  isDraft: boolean
  createdAt: string
  updatedAt: string
}

export interface Question {
  id: string
  text: string
  category: QuestionCategory
}

/* 내가 직접 넣은 질문 (기본 질문과 섞여 보임) */
export interface MyQuestion extends Question {
  createdAt: string
}

export type ReadingStatus = 'want' | 'reading' | 'done' | 'paused' // 읽고 싶은 · 읽는 중 · 완독 · 잠시 멈춤

export interface Book {
  id: string
  title: string
  author?: string
  status: ReadingStatus
  createdAt: string // 서재에 둔 날
  tone?: string // 책등 색 (고르지 않으면 제목에서 자동으로 정해짐)
  hidden?: boolean // 숨긴 책
  order?: number // 내가 정한 자리 ('내 순서'로 볼 때)
  finishedAt?: string // 완독한 날
  pausedAt?: string // 잠시 멈춘 날
}

export interface Quote {
  id: string
  text: string
  bookId?: string // 책 없이도 저장 가능
  page?: string
  source?: string
  whyItStayed?: string
  createdAt: string
}

/* AI 답변은 원본 기록과 따로 저장. 원본은 절대 수정하지 않음 */
export interface AiNote {
  id: string
  entryId: string
  mode: Exclude<AiMode, 'solo'>
  body: string
  createdAt: string
}

export type LinkTarget = { type: 'entry' | 'quote' | 'book' | 'question'; id: string }

export interface Link {
  id: string
  a: LinkTarget
  b: LinkTarget
  note?: string // 왜 이었는지
  createdBy: 'user' | 'ai-accepted' // AI 제안은 사용자가 수락했을 때만 연결
  createdAt: string
}

/* 설정 — 한 줄씩 이름과 값으로 보관 */
export interface Setting {
  key: string
  value: string
}
