-- 사유일기 2차: 초대 링크 하나로 여러 명 + 답글 단 사람 이름 보이기
-- Supabase > SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮음. 비밀 키 없음.

-- 1) 초대 링크: 7일 동안 최대 20명까지
alter table public.invites add column if not exists max_uses int not null default 20 check (max_uses between 1 and 50);
alter table public.invites add column if not exists use_count int not null default 0;

create table if not exists public.invite_uses (
  code text not null references public.invites(code) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  used_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.invite_uses enable row level security;
-- 앱에서 직접 읽거나 쓰는 길은 없음 (서버 함수만 씀)
revoke all on public.invite_uses from anon, authenticated;

create or replace function public.invite_preview(invite_code text)
returns text language sql stable security definer set search_path = '' as $$
  select p.display_name from public.invites i join public.profiles p on p.id = i.created_by
  where i.code = invite_code and i.use_count < i.max_uses and i.expires_at > now();
$$;

create or replace function public.accept_invite(invite_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inviter uuid; me uuid := auth.uid(); added int;
begin
  if me is null then raise exception '로그인이 필요해요'; end if;
  select created_by into inviter from public.invites
   where code = invite_code and use_count < max_uses and expires_at > now()
   for update;
  if inviter is null then raise exception '기간이 지났거나 인원이 다 찬 초대 링크예요'; end if;
  if inviter = me then raise exception '내가 만든 초대 링크예요'; end if;
  insert into public.friendships (user_a, user_b)
  values (least(me, inviter), greatest(me, inviter)) on conflict do nothing;
  insert into public.invite_uses (code, user_id) values (invite_code, me) on conflict do nothing;
  get diagnostics added = row_count;
  if added > 0 then
    update public.invites set use_count = use_count + 1, used_by = me, used_at = now() where code = invite_code;
  end if;
  return inviter;
end $$;

-- 2) 이름 보이기: 내가 볼 수 있는 글에 답글을 단 사람의 '이름'은 서로 친구가 아니어도 보임
create or replace function public.replied_where_i_can_see(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.replies r join public.shared_posts p on p.id = r.post_id
    where r.author_id = other
      and (p.author_id = auth.uid() or public.is_friend(p.author_id))
  );
$$;
revoke execute on function public.replied_where_i_can_see(uuid) from public, anon;
grant execute on function public.replied_where_i_can_see(uuid) to authenticated;

drop policy if exists "나와 친구만 읽기" on public.profiles;
drop policy if exists "나와 친구, 같은 글에 답한 사람 읽기" on public.profiles;
create policy "나와 친구, 같은 글에 답한 사람 읽기" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_friend(id) or public.replied_where_i_can_see(id));
