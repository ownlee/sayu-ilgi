/*
  친구와 나누기: 서버와 주고받는 일
  모든 읽기·쓰기는 서버의 보안 규칙(RLS)을 거친다. 여기서 막지 못한 것도 서버가 막는다.
*/
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './client'
import { db, saveEntry } from '../data/db'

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
  'id, author_id, local_entry_id, body, question_text, shared_at, updated_at, author:profiles(display_name), replies(id, post_id, author_id, parent_id, body, created_at, author:profiles(display_name))'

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
export async function getMySharedForEntry(me: string, entryId: string): Promise<SharedPost | null> {
  return must(
    await supabase.from('shared_posts').select(postCols).eq('author_id', me).eq('local_entry_id', entryId).maybeSingle(),
  ) as unknown as SharedPost | null
}
/* 처음이면 새로 나누고, 이미 나눴으면 지금 내용으로 다시 나눈다 (원본은 그대로) */
export async function shareEntry(me: string, entry: { id: string; body: string; questionText?: string }) {
  const existing = must(
    await supabase.from('shared_posts').select('id').eq('author_id', me).eq('local_entry_id', entry.id).maybeSingle(),
  )
  const content = { body: entry.body, question_text: entry.questionText ?? null }
  if (existing) {
    must(await supabase.from('shared_posts').update({ ...content, updated_at: new Date().toISOString() }).eq('id', existing.id))
    return existing.id as string
  }
  const row = must(await supabase.from('shared_posts').insert({ ...content, local_entry_id: entry.id }).select('id').single())
  return row.id as string
}
/* 내가 나눈 글 고치기: 이 기기에 원본이 있으면 원본도 같은 내용으로 (내가 쓴 글이니 함께 바뀐다) */
export async function editMyPost(post: SharedPost, body: string) {
  const text = body.trim()
  must(await supabase.from('shared_posts').update({ body: text, updated_at: new Date().toISOString() }).eq('id', post.id))
  const local = await db.entries.get(post.local_entry_id)
  if (local) await saveEntry({ ...local, body: text })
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
