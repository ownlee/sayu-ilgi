/*
  화면에서 저장소를 읽는 길
  useLiveQuery: 저장소가 바뀌면 화면이 저절로 다시 그려진다.
*/
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import type { AiNote, Book, Entry, Link, LinkTarget, Quote } from './types'

export const useEntries = () =>
  useLiveQuery(async () => (await db.entries.orderBy('createdAt').reverse().toArray()) as Entry[], [], [] as Entry[])

export const useEntry = (id: string) => useLiveQuery(() => db.entries.get(id), [id])

export const useQuotes = () =>
  useLiveQuery(async () => (await db.quotes.orderBy('createdAt').reverse().toArray()) as Quote[], [], [] as Quote[])

export const useBooks = () =>
  useLiveQuery(async () => (await db.books.orderBy('createdAt').reverse().toArray()) as Book[], [], [] as Book[])

export const useBook = (id: string) => useLiveQuery(() => db.books.get(id), [id])

export const useNotes = (entryId: string) =>
  useLiveQuery(
    async () => (await db.notes.where('entryId').equals(entryId).toArray()) as AiNote[],
    [entryId],
    [] as AiNote[],
  )

export const useLinks = () =>
  useLiveQuery(async () => (await db.links.orderBy('createdAt').reverse().toArray()) as Link[], [], [] as Link[])

/* 이 기록·문장에 이어진 것들 */
export function useLinksOf(t: LinkTarget) {
  const all = useLinks()
  const same = (x: LinkTarget, y: LinkTarget) => x.type === y.type && x.id === y.id
  return all
    .filter((l) => same(l.a, t) || same(l.b, t))
    .map((l) => ({ link: l, other: same(l.a, t) ? l.b : l.a }))
}

/* 다시 만나는 생각: 2주보다 오래된 기록 중 하나 (날마다 같은 것이 나오게) */
export function useResurfaced() {
  const entries = useEntries()
  const old = entries.filter((e) => !e.isDraft && Date.now() - new Date(e.createdAt).getTime() > 14 * 86_400_000)
  if (!old.length) return undefined
  const dayNumber = Math.floor(Date.now() / 86_400_000)
  return old[dayNumber % old.length]
}

/* 내가 직접 넣은 질문 — 최근에 넣은 것이 위로 */
export const useMyQuestions = () =>
  useLiveQuery(() => db.myQuestions.orderBy('createdAt').reverse().toArray(), [], [])
