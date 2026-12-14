/*
  친구와 나누기: 서버와 주고받는 일
  모든 읽기·쓰기는 서버의 보안 규칙(RLS)을 거친다. 여기서 막지 못한 것도 서버가 막는다.
*/
import { useCallback, useEffect, useState } from 'react'
import { supabase, useSession } from './client'
import { db, saveEntry, saveQuote } from '../data/db'
import type { Entry, Quote } from '../data/types'

export interface Profile {
  id: string
  display_name: string
}
export interface SharedPost {
  id: string
  author_id: string
  local_entry_id: string
  body: string
  question_text: string | null
  quote_text: string | null // 책 문장을 나눈 글이면 그 문장
  book_title: string | null
  book_author: string | null
  page: string | null
  shared_at: string
  updated_at: string
  author: { display_name: string } | null
  replies: Reply[]
}
export interface Reply {
  id: string
  post_id: string
  author_id: string
  parent_id: string | null
  body: string
  created_at: string
  author: { display_name: string } | null
}
export interface Friend {
  id: string
  display_name: string | null
  since: string
}

const postCols =
  'id, author_id, local_entry_id, body, question_text, quote_text, book_title, book_author, page, shared_at, updated_at, author:profiles(display_name), replies(id, post_id, author_id, parent_id, body, created_at, author:profiles(display_name))'

/* 서버에서 읽어 오는 작은 도우미: 값 · 불러오는 중 · 에러 · 다시 읽기 */
export function useRemote<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps)
  const reload = useCallback(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true }))
    run()
      .then((data) => alive && setState({ data, loading: false }))
      .catch((error) => alive && setState({ error, loading: false }))
    return () => {
      alive = false
    }
  }, [run])
  useEffect(() => reload(), [reload])
  return { ...state, reload }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any
function must<T = Row>(r: { data: unknown; error: unknown }): T {
  if (r.error) throw r.error
  return r.data as T
}

/* ── 내 프로필 ── */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  return must(await supabase.from('profiles').select('id, display_name').eq('id', userId).maybeSingle())
}
export async function renameMe(userId: string, name: string) {
  must(await supabase.from('profiles').update({ display_name: name.trim().slice(0, 40) }).eq('id', userId))
}

/* ── 친구 ── */
export async function listFriends(me: string): Promise<Friend[]> {
  const rows = must<{ user_a: string; user_b: string; created_at: string }[]>(
    await supabase.from('friendships').select('user_a, user_b, created_at'),
  )
  const ids = rows.map((r) => (r.user_a === me ? r.user_b : r.user_a))
  if (ids.length === 0) return []
  const names = must<Profile[]>(await supabase.from('profiles').select('id, display_name').in('id', ids))
  return rows.map((r) => {
    const id = r.user_a === me ? r.user_b : r.user_a
    return { id, display_name: names.find((n) => n.id === id)?.display_name ?? null, since: r.created_at }
  })
}
export async function unfriend(me: string, other: string) {
  const [a, b] = me < other ? [me, other] : [other, me]
  must(await supabase.from('friendships').delete().eq('user_a', a).eq('user_b', b))
}

/* ── 초대 ── */
export async function createInvite(): Promise<string> {
  const row = must(await supabase.from('invites').insert({}).select('code').single())
  return row.code as string
}
export async function invitePreview(code: string): Promise<string | null> {
  return must(await supabase.rpc('invite_preview', { invite_code: code })) as string | null
}
export async function acceptInvite(code: string): Promise<string> {
  return must(await supabase.rpc('accept_invite', { invite_code: code })) as string
}
export function inviteUrl(code: string) {
  return `${window.location.origin}/invite/${code}`
}

/* ── 나눈 글 ── */
export async function listSharedPosts(): Promise<SharedPost[]> {
  return must(await supabase.from('shared_posts').select(postCols).order('updated_at', { ascending: false })) as unknown as SharedPost[]
}
export async function getSharedPost(id: string): Promise<SharedPost | null> {
  return must(await supabase.from('shared_posts').select(postCols).eq('id', id).maybeSingle()) as unknown as SharedPost | null
}
export async function getMySharedFor(me: string, localId: string): Promise<SharedPost | null> {
  return must(
    await supabase.from('shared_posts').select(postCols).eq('author_id', me).eq('local_entry_id', localId).maybeSingle(),
  ) as unknown as SharedPost | null
}

/* 나눌 내용: 기록이든 책 문장이든 같은 모양으로 */
export interface SharePayload {
  localId: string // 이 기기의 기록 id 또는 문장 id
  body: string // 내 생각 (문장이면 '마음에 남은 이유', 비어도 됨)
  questionText?: string | null
  quote?: { text: string; bookTitle?: string; bookAuthor?: string; page?: string }
}

/* 이 기기의 문장 하나 → 나눌 내용 (책 제목·저자·쪽까지) */
export async function quoteInfo(quoteId: string): Promise<SharePayload['quote'] | undefined> {
  const q = await db.quotes.get(quoteId)
  if (!q) return undefined
  const book = q.bookId ? await db.books.get(q.bookId) : undefined
  return { text: q.text, bookTitle: book?.title ?? q.source, bookAuthor: book?.author, page: q.page }
}
/* withThought: 문장에 단 내 생각(whyItStayed)도 함께 나눌지 */
export async function quotePayload(quote: Quote, withThought = true): Promise<SharePayload> {
  return { localId: quote.id, body: withThought ? (quote.whyItStayed ?? '') : '', quote: await quoteInfo(quote.id) }
}
export async function entryPayload(entry: Entry, questionText?: string): Promise<SharePayload> {
  // 문장에 붙인 생각이면 그 문장과 책 정보도 함께
  return { localId: entry.id, body: entry.body, questionText, quote: entry.quoteId ? await quoteInfo(entry.quoteId) : undefined }
}

/* 처음이면 새로 나누고, 이미 나눴으면 지금 내용으로 다시 나눈다 (원본은 그대로) */
export async function share(me: string, p: SharePayload) {
  const existing = must(
    await supabase.from('shared_posts').select('id').eq('author_id', me).eq('local_entry_id', p.localId).maybeSingle(),
  )
  const content = {
    body: p.body.trim(),
    question_text: p.questionText ?? null,
    quote_text: p.quote?.text ?? null,
    book_title: p.quote?.bookTitle ?? null,
    book_author: p.quote?.bookAuthor ?? null,
    page: p.quote?.page ?? null,
  }
  if (existing) {
    must(await supabase.from('shared_posts').update({ ...content, updated_at: new Date().toISOString() }).eq('id', existing.id))
    return existing.id as string
  }
  const row = must(await supabase.from('shared_posts').insert({ ...content, local_entry_id: p.localId }).select('id').single())
  return row.id as string
}
export async function shareEntry(me: string, entry: Entry, questionText?: string) {
  return share(me, await entryPayload(entry, questionText))
}

/* 내가 나눈 글 고치기: 이 기기에 원본이 있으면 원본도 같은 내용으로 (내가 쓴 글이니 함께 바뀐다) */
export async function editMyPost(post: SharedPost, body: string) {
  const text = body.trim()
  must(await supabase.from('shared_posts').update({ body: text, updated_at: new Date().toISOString() }).eq('id', post.id))
  const local = await db.entries.get(post.local_entry_id)
  if (local) await saveEntry({ ...local, body: text })
  const quote = await db.quotes.get(post.local_entry_id)
  if (quote) await saveQuote({ ...quote, whyItStayed: text || undefined })
}

/* 거두기: 서버의 복사본과 그 답글이 지워진다. 기기 안 원본은 그대로 */
export async function unshare(postId: string) {
  must(await supabase.from('shared_posts').delete().eq('id', postId))
}

/* ── 답글 ── */
export async function listReplies(postId: string): Promise<Reply[]> {
  return must(
    await supabase
      .from('replies')
      .select('id, post_id, author_id, parent_id, body, created_at, author:profiles(display_name)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true }),
  ) as unknown as Reply[]
}
export async function addReply(postId: string, body: string, parentId: string | null) {
  must(await supabase.from('replies').insert({ post_id: postId, body: body.trim(), parent_id: parentId }))
}
export async function updateReply(id: string, body: string) {
  must(await supabase.from('replies').update({ body: body.trim() }).eq('id', id))
}
export async function deleteReply(id: string) {
  must(await supabase.from('replies').delete().eq('id', id))
}

/* ── 새 답글 표시: 마지막으로 본 때를 이 기기에만 기억 ── */
const seenKey = 'sayu:shared-seen'
function readSeen(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(seenKey) ?? '{}')
  } catch {
    return {}
  }
}
export function markSeen(postId: string) {
  try {
    const s = readSeen()
    s[postId] = new Date().toISOString()
    localStorage.setItem(seenKey, JSON.stringify(s))
  } catch {
    /* 저장 못 해도 괜찮다 */
  }
}
export function hasNewReplies(post: SharedPost, me: string) {
  const seen = readSeen()[post.id]
  return post.replies.some((r) => r.author_id !== me && (!seen || r.created_at > seen))
}

/* ── 알림 (앱 안): 내 글에 달린 친구 답글, 내 답글에 달린 답글 ──
   서버에 따로 저장하지 않고, 볼 수 있는 글과 답글에서 고른다. 확인한 때는 이 기기에 기록 */
export type Alert = { reply: Reply; post: SharedPost; why: 'post' | 'reply' }
const alertsKey = 'sayu:alerts-seen'
export function alertsFrom(posts: SharedPost[], me: string): Alert[] {
  const out: Alert[] = []
  for (const post of posts)
    for (const r of post.replies) {
      if (r.author_id === me) continue
      const parent = r.parent_id ? post.replies.find((x) => x.id === r.parent_id) : null
      if (parent?.author_id === me) out.push({ reply: r, post, why: 'reply' })
      else if (post.author_id === me) out.push({ reply: r, post, why: 'post' })
    }
  return out.sort((a, b) => b.reply.created_at.localeCompare(a.reply.created_at))
}
export function alertsSeenAt() {
  try {
    return localStorage.getItem(alertsKey) ?? ''
  } catch {
    return ''
  }
}
export function markAlertsSeen() {
  try {
    localStorage.setItem(alertsKey, new Date().toISOString())
  } catch {
    /* 저장 못 해도 괜찮다 */
  }
  window.dispatchEvent(new Event('sayu:alerts-seen'))
}
/* 새 알림 수: 로그인했을 때만, 화면에 돌아올 때마다 다시 센다 */
export function useNewAlertCount() {
  const session = useSession()
  const me = session?.user.id
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!me) return setCount(0)
    let alive = true
    const check = () =>
      listSharedPosts()
        .then((posts) => {
          const seen = alertsSeenAt()
          if (alive) setCount(alertsFrom(posts, me).filter((a) => a.reply.created_at > seen).length)
        })
        .catch(() => {})
    void check()
    const onVisible = () => document.visibilityState === 'visible' && void check()
    const onSeen = () => setCount(0)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('sayu:alerts-seen', onSeen)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('sayu:alerts-seen', onSeen)
    }
  }, [me])
  return count
}
