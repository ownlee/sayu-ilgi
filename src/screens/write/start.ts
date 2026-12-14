/* 쓰기 화면으로 넘길 정보와 주소 */
export type WriteKind = 'free' | 'question' | 'quote'

export interface WriteState {
  kind: WriteKind
  ai: boolean // false = 혼자 쓰기
  questionText?: string
  bookId?: string
  bookTitle?: string
  continueFrom?: string // 이어 쓸 지난 기록 id
  editId?: string // 고칠 기록 id (있으면 새로 쓰기가 아니라 고치기)
}

export const routeFor = (kind: WriteKind) => (kind === 'quote' ? '/quote/new' : '/write')
