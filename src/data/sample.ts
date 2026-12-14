/*
  시안용 예시 데이터
  실제 저장 기능(5단계)을 연결하기 전까지 화면이 어떻게 보이는지 확인하는 용도입니다.
*/
import type { Book, Entry, LinkTarget, Quote, QuestionCategory } from './types'

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

export type SampleEntry = Entry & { note?: { mode: 'together' | 'organize'; body: string }; category?: QuestionCategory }

export const sampleEntries: SampleEntry[] = [
  {
    id: 'e-1',
    kind: 'question',
    category: '자기 탐구',
    body: '일이 끝나도 머릿속에서 그날을 다시 재생한다. 잘한 것보다 놓친 장면이 더 오래 남는 건 왜일까.',
    aiMode: 'together',
    questionId: 'q-self-1',
    isDraft: false,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    note: {
      mode: 'together',
      body: '놓친 장면이 오래 남는다는 건 그만큼 그 장면을 아낀다는 뜻일 수도 있어요. 오늘 다시 재생된 장면 하나를 골라, 그때 정말 바랐던 것이 무엇이었는지 적어 보면 어떨까요?',
    },
  },
  {
    id: 'e-2',
    kind: 'free',
    body: '비 오는 날 버스 창에 맺힌 물방울. 아무 생각 없이 바라보는 시간이 오랜만이었다.',
    aiMode: 'solo',
    isDraft: false,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
  {
    id: 'e-3',
    kind: 'quote-note',
    body: '천천히 사는 건 게으른 게 아니라, 무엇을 남길지 고르는 일일지도.',
    aiMode: 'solo',
    quoteId: 'qt-1',
    isDraft: false,
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
  {
    id: 'e-4',
    kind: 'question',
    category: '감정과 관계',
    body: '말하지 못한 건 대부분 미움이 아니라 고마움이었다. 고마움은 왜 더 어려울까.',
    aiMode: 'solo',
    questionId: 'q-rel-1',
    isDraft: false,
    createdAt: daysAgo(8),
    updatedAt: daysAgo(8),
  },
  {
    id: 'e-5',
    kind: 'free',
    body: '오늘은 쓸 말이 없다. 없다는 것도 적어 둔다.',
    aiMode: 'solo',
    isDraft: false,
    createdAt: daysAgo(11),
    updatedAt: daysAgo(11),
  },
  {
    id: 'e-6',
    kind: 'question',
    category: '철학적 사유',
    body: '좋은 하루와 의미 있는 하루는 다른 것 같다. 좋은 하루는 아무 일도 없었고, 의미 있는 하루는 대체로 힘들었다.',
    aiMode: 'organize',
    questionId: 'q-phil-1',
    isDraft: false,
    createdAt: daysAgo(16),
    updatedAt: daysAgo(16),
    note: {
      mode: 'organize',
      body: '핵심 — 좋음과 의미를 다른 축으로 보고 있음 / 흐름 — 하루의 평온 → 힘듦 → 남는 것 / 발견 — 힘든 날에도 남는 것이 있다는 전제',
    },
  },
  {
    id: 'e-7',
    kind: 'free',
    body: '지하철에서 낯선 사람이 자리를 비켜 주는 걸 봤다. 그 장면이 하루를 조금 바꿨다.',
    aiMode: 'solo',
    isDraft: false,
    createdAt: daysAgo(19),
    updatedAt: daysAgo(19),
  },
  {
    id: 'e-old',
    kind: 'free',
    body: '익숙한 길도 걷는 속도를 바꾸면 처음 보는 풍경이 된다. 생각도 그럴까.',
    aiMode: 'solo',
    isDraft: false,
    createdAt: daysAgo(23),
    updatedAt: daysAgo(23),
  },
  {
    id: 'e-8',
    kind: 'question',
    category: '성장과 변화',
    body: '1년 전에는 혼자 있는 시간이 불안했는데, 요즘은 그 시간이 있어야 하루가 정리된다.',
    aiMode: 'solo',
    questionId: 'q-grow-1',
    isDraft: false,
    createdAt: daysAgo(34),
    updatedAt: daysAgo(34),
  },
  {
    id: 'e-9',
    kind: 'question',
    category: '사고 실험과 상상',
    body: '아무도 나를 기억하지 못한다면, 아마 평소에 미뤄 둔 말들을 다 해 버릴 것 같다.',
    aiMode: 'solo',
    questionId: 'q-imag-1',
    isDraft: true,
    createdAt: daysAgo(41),
    updatedAt: daysAgo(41),
  },
  {
    id: 'e-10',
    kind: 'quote-note',
    body: '자리를 내어 준다는 건 내 쪽이 조금 좁아진다는 뜻이기도 하다.',
    aiMode: 'solo',
    quoteId: 'qt-5',
    isDraft: false,
    createdAt: daysAgo(55),
    updatedAt: daysAgo(55),
  },
]

/* 서로 이어 둔 것들 (사용자가 직접 연결한 것만) */
export const sampleLinks: { id: string; a: LinkTarget; b: LinkTarget; note?: string }[] = [
  { id: 'l-1', a: { type: 'entry', id: 'e-old' }, b: { type: 'quote', id: 'qt-4' }, note: '같은 이야기를 하고 있다' },
  { id: 'l-2', a: { type: 'entry', id: 'e-3' }, b: { type: 'quote', id: 'qt-1' } },
  { id: 'l-3', a: { type: 'entry', id: 'e-8' }, b: { type: 'entry', id: 'e-5' }, note: '빈 날도 정리의 일부' },
  { id: 'l-4', a: { type: 'entry', id: 'e-10' }, b: { type: 'quote', id: 'qt-5' } },
  { id: 'l-5', a: { type: 'entry', id: 'e-7' }, b: { type: 'entry', id: 'e-4' }, note: '고마움에 대하여' },
]

export const sampleBooks: (Book & { tone: string })[] = [
  { id: 'b-1', title: '월든', author: '헨리 데이비드 소로', status: 'reading', createdAt: daysAgo(14), tone: '#5b6e5a' },
  { id: 'b-2', title: '자기만의 방', author: '버지니아 울프', status: 'reading', createdAt: daysAgo(30), tone: '#7a5a48' },
  { id: 'b-3', title: '아침의 피아노', author: '김진영', status: 'want', createdAt: daysAgo(4), tone: '#4f6a80' },
  { id: 'b-4', title: '밤의 도서관', author: '알베르토 망구엘', status: 'want', createdAt: daysAgo(9), tone: '#56506b' },
  { id: 'b-5', title: '사람, 장소, 환대', author: '김현경', status: 'paused', createdAt: daysAgo(62), pausedAt: daysAgo(40), tone: '#7a3b3f' },
  { id: 'b-6', title: '모래의 책', author: '호르헤 루이스 보르헤스', status: 'done', createdAt: daysAgo(120), finishedAt: daysAgo(3), tone: '#66693c' },
  { id: 'b-7', title: '느리게 산다는 것의 의미', author: '피에르 쌍소', status: 'done', createdAt: daysAgo(200), finishedAt: daysAgo(26), tone: '#a15d3d' },
]

export const sampleQuotes: (Quote & { whyItStayed?: string })[] = [
  {
    id: 'qt-1',
    text: '나는 숲으로 갔다. 삶의 본질적인 사실들만을 마주하고 싶었기 때문이다.',
    bookId: 'b-1',
    page: '42',
    whyItStayed: '본질만 남기고 덜어내는 일이 요즘 내 과제 같아서.',
    createdAt: daysAgo(5),
  },
  { id: 'qt-2', text: '시간은 내가 낚시하는 강물이다.', bookId: 'b-1', page: '108', createdAt: daysAgo(12) },
  {
    id: 'qt-3',
    text: '여성이 소설을 쓰려면 돈과 자기만의 방이 있어야 한다.',
    bookId: 'b-2',
    page: '17',
    whyItStayed: '마음의 방도 공간이 있어야 생긴다는 생각.',
    createdAt: daysAgo(21),
  },
  { id: 'qt-4', text: '우리는 같은 강물에 두 번 발을 담글 수 없다.', createdAt: daysAgo(2), source: '어디서 봤는지 기억나지 않는 문장' },
  { id: 'qt-5', text: '환대란 자리를 내어 주는 일이다.', bookId: 'b-5', page: '89', createdAt: daysAgo(55) },
]

/* 달력에 함께 올릴 책의 일들 */
export type BookEvent = { bookId: string; title: string; tone?: string; what: '완독' | '잠시 멈춤'; at: string }

export function bookEvents(list: (Book & { tone?: string })[]): BookEvent[] {
  const out: BookEvent[] = []
  for (const b of list) {
    if (b.pausedAt) out.push({ bookId: b.id, title: b.title, tone: b.tone, what: '잠시 멈춤', at: b.pausedAt })
    if (b.finishedAt) out.push({ bookId: b.id, title: b.title, tone: b.tone, what: '완독', at: b.finishedAt })
  }
  return out
}

export function relativeDay(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff <= 0) return '오늘'
  if (diff === 1) return '어제'
  if (diff < 7) return `${diff}일 전`
  if (diff < 30) return `${Math.floor(diff / 7)}주 전`
  return `${Math.floor(diff / 30)}달 전`
}
