/*
  기기 안 저장소 (IndexedDB)
  - 기록·문장·책·AI 주석·연결·설정을 이 기기 안에만 보관한다. 서버로 나가지 않는다.
  - Dexie는 IndexedDB를 쉽게 쓰게 해 주는 도구.
  - 처음 켰을 때만 예시 기록을 한 번 넣어 둔다 (설정에서 지울 수 있음).
*/
import Dexie, { type Table } from 'dexie'
import type { AiNote, Book, Entry, Link, LinkTarget, MyQuestion, Quote, QuestionCategory, Setting } from './types'

class SayuDB extends Dexie {
  entries!: Table<Entry, string>
  quotes!: Table<Quote, string>
  books!: Table<Book, string>
  notes!: Table<AiNote, string>
  links!: Table<Link, string>
  settings!: Table<Setting, string>
  myQuestions!: Table<MyQuestion, string>

  constructor() {
    super('sayu-ilgi')
    this.version(1).stores({
      entries: 'id, createdAt, kind, isDraft, quoteId',
      quotes: 'id, createdAt, bookId',
      books: 'id, createdAt, status',
      notes: 'id, entryId',
      links: 'id, createdAt',
      settings: 'key',
    })
    // 2번째 판: 내가 직접 넣는 질문 표를 더함 (기존 기록은 그대로 남음)
    this.version(2).stores({
      myQuestions: 'id, createdAt, category',
    })
  }
}

export const db = new SayuDB()

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

const now = () => new Date().toISOString()

/* ── 기록 ── */
export async function saveEntry(
  input: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  note?: { mode: 'together' | 'organize'; body: string },
) {
  const id = input.id ?? newId('e')
  const at = now()
  const existing = input.id ? await db.entries.get(input.id) : undefined
  await db.entries.put({ ...input, id, createdAt: existing?.createdAt ?? at, updatedAt: at })
  if (note) await db.notes.put({ id: newId('n'), entryId: id, mode: note.mode, body: note.body, createdAt: at })
  return id
}

export const deleteEntry = async (id: string) => {
  await db.entries.delete(id)
  await db.notes.where('entryId').equals(id).delete()
  await removeLinksTo({ type: 'entry', id })
}

/* ── 문장 ── */
export async function saveQuote(input: Omit<Quote, 'id' | 'createdAt'> & { id?: string }) {
  const id = input.id ?? newId('q')
  await db.quotes.put({ ...input, id, createdAt: (await db.quotes.get(id))?.createdAt ?? now() })
  return id
}

export async function deleteQuote(id: string) {
  await db.quotes.delete(id)
  await removeLinksTo({ type: 'quote', id })
}

/* ── 책 ── */
export async function saveBook(input: Omit<Book, 'id' | 'createdAt'> & { id?: string }) {
  const id = input.id ?? newId('b')
  const existing = id ? await db.books.get(id) : undefined
  await db.books.put({ ...existing, ...input, id, createdAt: existing?.createdAt ?? now() })
  return id
}

/* 상태를 바꿀 때 완독·잠시 멈춤은 그날 날짜를 함께 남김 */
export async function setBookStatus(id: string, status: Book['status']) {
  const book = await db.books.get(id)
  if (!book) return
  const today = now()
  await db.books.put({
    ...book,
    status,
    finishedAt: status === 'done' ? today : book.finishedAt,
    pausedAt: status === 'paused' ? today : book.pausedAt,
  })
}

export const setBookHidden = async (id: string, hidden: boolean) => {
  const book = await db.books.get(id)
  if (book) await db.books.put({ ...book, hidden })
}

/* 책을 지워도 그 책에서 남긴 문장은 남긴다 (책 이름만 떨어져 나감) */
export async function deleteBook(id: string) {
  const quotes = await db.quotes.where('bookId').equals(id).toArray()
  await db.quotes.bulkPut(quotes.map(({ bookId: _b, ...q }) => q))
  await db.books.delete(id)
  await removeLinksTo({ type: 'book', id })
}

/* 내가 정한 자리 저장 */
export async function reorderBooks(ids: string[]) {
  const books = await db.books.bulkGet(ids)
  await db.books.bulkPut(books.flatMap((b, i) => (b ? [{ ...b, order: i }] : [])))
}

/* ── 숨긴 책 비밀번호 ──
   기기 안 기록 자체를 잠그지는 못한다. 무심코 열어 보는 것을 막는 정도.
   비밀번호는 그대로 두지 않고, 되돌릴 수 없는 형태(해시)로만 보관한다. */
async function hashCode(code: string, salt: string) {
  const bytes = new TextEncoder().encode(`${salt}:${code}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function setHiddenCode(code: string) {
  const salt = newId('s')
  await setSetting('hiddenSalt', salt)
  await setSetting('hiddenCode', await hashCode(code, salt))
}

export async function hasHiddenCode() {
  return Boolean(await getSetting('hiddenCode'))
}

export async function checkHiddenCode(code: string) {
  const saved = await getSetting('hiddenCode')
  if (!saved) return true
  return (await hashCode(code, await getSetting('hiddenSalt'))) === saved
}

export async function clearHiddenCode() {
  await setSetting('hiddenCode', '')
  await setSetting('hiddenSalt', '')
}

/* ── 내가 넣은 질문 ── */
export async function addMyQuestion(category: QuestionCategory, text: string) {
  const q: MyQuestion = { id: newId('mq'), category, text: text.trim(), createdAt: new Date().toISOString() }
  await db.myQuestions.put(q)
  return q
}

export const deleteMyQuestion = (id: string) => db.myQuestions.delete(id)

/* ── 연결 ── */
const same = (x: LinkTarget, y: LinkTarget) => x.type === y.type && x.id === y.id

export async function addLink(a: LinkTarget, b: LinkTarget, note?: string, createdBy: Link['createdBy'] = 'user') {
  const all = await db.links.toArray()
  if (all.some((l) => (same(l.a, a) && same(l.b, b)) || (same(l.a, b) && same(l.b, a)))) return
  await db.links.put({ id: newId('l'), a, b, note: note?.trim() || undefined, createdBy, createdAt: now() })
}

export const removeLink = (id: string) => db.links.delete(id)

async function removeLinksTo(t: LinkTarget) {
  const all = await db.links.toArray()
  await db.links.bulkDelete(all.filter((l) => same(l.a, t) || same(l.b, t)).map((l) => l.id))
}

/* ── 설정 ── */
export async function getSetting(key: string, fallback = '') {
  return (await db.settings.get(key))?.value ?? fallback
}
export const setSetting = (key: string, value: string) => db.settings.put({ key, value })

/* ── 처음 켰을 때 ──
   예전에는 예시 기록을 넣었지만, 친구들이 쓰기 시작하면서 빈 상태로 시작한다.
   (예시 데이터는 sample.ts에 남아 있고, 디자인 확인 화면 등에서만 쓴다) */
export async function seedOnce() {
  if ((await getSetting('seeded')) === 'yes') return
  await db.settings.put({ key: 'seeded', value: 'yes' })
}

/* ── 예전에 들어간 예시만 지우기 (설정에서 사용) ──
   내가 고친 예시(글·문장·내 생각을 바꾼 것)는 내 기록으로 보고 남긴다.
   예시 책은 내 문장이 하나라도 남아 있으면 남긴다. */
async function samplesToRemove() {
  const { sampleEntries, sampleQuotes, sampleBooks, sampleLinks } = await import('./sample')
  const entries: string[] = []
  for (const s of sampleEntries) {
    const e = await db.entries.get(s.id)
    if (e && e.body === s.body) entries.push(s.id)
  }
  const quotes: string[] = []
  for (const s of sampleQuotes) {
    const q = await db.quotes.get(s.id)
    if (q && q.text === s.text && (q.whyItStayed ?? '') === (s.whyItStayed ?? '')) quotes.push(s.id)
  }
  const books: string[] = []
  for (const b of sampleBooks) {
    if (!(await db.books.get(b.id))) continue
    const left = await db.quotes.filter((q) => q.bookId === b.id && !quotes.includes(q.id)).count()
    if (!left) books.push(b.id)
  }
  const links = (await db.links.bulkGet(sampleLinks.map((l) => l.id))).flatMap((l) => (l ? [l.id] : []))
  return { entries, quotes, books, links }
}
export async function countSamples() {
  const r = await samplesToRemove()
  return { entries: r.entries.length, quotes: r.quotes.length, books: r.books.length }
}
export async function removeSamples() {
  const r = await samplesToRemove()
  await db.transaction('rw', [db.entries, db.quotes, db.books, db.notes, db.links], async () => {
    await db.entries.bulkDelete(r.entries)
    await db.notes.where('entryId').anyOf(r.entries).delete()
    await db.quotes.bulkDelete(r.quotes)
    await db.books.bulkDelete(r.books)
    await db.links.bulkDelete(r.links)
    // 지운 예시에 이어 둔 내 연결도 함께 정리
    const gone = new Set([...r.entries, ...r.quotes, ...r.books])
    const dangling = await db.links.filter((l) => gone.has(l.a.id) || gone.has(l.b.id)).primaryKeys()
    await db.links.bulkDelete(dangling as string[])
  })
  return { entries: r.entries.length, quotes: r.quotes.length, books: r.books.length }
}

/* 예시를 포함해 모두 지우기 (설정에서 사용) */
export async function clearAll() {
  await db.transaction('rw', [db.entries, db.quotes, db.books, db.notes, db.links, db.settings, db.myQuestions], async () => {
    await Promise.all([
      db.entries.clear(),
      db.quotes.clear(),
      db.books.clear(),
      db.notes.clear(),
      db.links.clear(),
      db.myQuestions.clear(),
    ])
    await db.settings.put({ key: 'seeded', value: 'yes' }) // 지운 뒤 예시가 다시 생기지 않게
  })
}
