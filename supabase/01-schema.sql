-- 사유일기 친구 답글 토론: 표 5개 + 보안 규칙(RLS)
-- Supabase > SQL Editor 에 통째로 붙여 넣고 Run.
-- 이 파일에는 비밀 키가 없습니다. 여러 번 실행해도 되도록 if not exists / or replace 사용.

-- 1) 사람 ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '이름 없음' check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

-- 구글로 처음 로그인하면 프로필 자동 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '이름 없음'), 40))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2) 친구 관계 (user_a < user_b 로 한 줄만) ------------------------------------
create table if not exists public.friendships (
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

create or replace function public.is_friend(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.user_a = least(auth.uid(), other) and f.user_b = greatest(auth.uid(), other)
  );
$$;

-- 3) 초대 링크 --------------------------------------------------------------
create table if not exists public.invites (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz
);

-- 초대한 사람 이름 미리 보기 (코드를 아는 사람만)
create or replace function public.invite_preview(invite_code text)
returns text language sql stable security definer set search_path = '' as $$
  select p.display_name from public.invites i join public.profiles p on p.id = i.created_by
  where i.code = invite_code and i.used_by is null and i.expires_at > now();
$$;

-- 초대 수락: 코드가 맞을 때만 친구 관계가 생김 (표에 직접 넣는 길은 없음)
create or replace function public.accept_invite(invite_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inviter uuid; me uuid := auth.uid();
begin
  if me is null then raise exception '로그인이 필요해요'; end if;
  select created_by into inviter from public.invites
   where code = invite_code and used_by is null and expires_at > now()
   for update;
  if inviter is null then raise exception '쓸 수 없는 초대 링크예요'; end if;
  if inviter = me then raise exception '내가 만든 초대 링크예요'; end if;
  insert into public.friendships (user_a, user_b)
  values (least(me, inviter), greatest(me, inviter)) on conflict do nothing;
  update public.invites set used_by = me, used_at = now() where code = invite_code;
  return inviter;
end $$;

-- 4) 나눈 글 (복사본) -------------------------------------------------------
create table if not exists public.shared_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  local_entry_id text not null,
  body text not null check (char_length(body) between 1 and 20000),
  question_text text check (char_length(question_text) <= 500),
  shared_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (author_id, local_entry_id)
);

-- 5) 답글 (답글의 답글은 한 단계까지) ---------------------------------------
create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.shared_posts(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  parent_id uuid references public.replies(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists replies_post_idx on public.replies(post_id);

create or replace function public.check_reply_depth()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.replies r
    where r.id = new.parent_id and r.post_id = new.post_id and r.parent_id is null
  ) then raise exception '답글의 답글은 한 단계까지만 가능해요'; end if;
  return new;
end $$;
drop trigger if exists reply_depth on public.replies;
create trigger reply_depth before insert on public.replies
  for each row execute function public.check_reply_depth();

-- 보안 규칙 (RLS) -----------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.friendships  enable row level security;
alter table public.invites      enable row level security;
alter table public.shared_posts enable row level security;
alter table public.replies      enable row level security;

drop policy if exists "나와 친구만 읽기" on public.profiles;
create policy "나와 친구만 읽기" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_friend(id));
drop policy if exists "내 이름만 고치기" on public.profiles;
create policy "내 이름만 고치기" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "당사자만 읽기" on public.friendships;
create policy "당사자만 읽기" on public.friendships for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));
drop policy if exists "당사자만 끊기" on public.friendships;
create policy "당사자만 끊기" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (user_a, user_b));

drop policy if exists "만든 사람만 읽기" on public.invites;
create policy "만든 사람만 읽기" on public.invites for select to authenticated
  using (created_by = (select auth.uid()));
drop policy if exists "내 이름으로만 만들기" on public.invites;
create policy "내 이름으로만 만들기" on public.invites for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "만든 사람만 지우기" on public.invites;
create policy "만든 사람만 지우기" on public.invites for delete to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists "쓴 사람과 친구만 읽기" on public.shared_posts;
create policy "쓴 사람과 친구만 읽기" on public.shared_posts for select to authenticated
  using (author_id = (select auth.uid()) or public.is_friend(author_id));
drop policy if exists "내 이름으로만 나누기" on public.shared_posts;
create policy "내 이름으로만 나누기" on public.shared_posts for insert to authenticated
  with check (author_id = (select auth.uid()));
drop policy if exists "쓴 사람만 다시 나누기" on public.shared_posts;
create policy "쓴 사람만 다시 나누기" on public.shared_posts for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
drop policy if exists "쓴 사람만 거두기" on public.shared_posts;
create policy "쓴 사람만 거두기" on public.shared_posts for delete to authenticated
  using (author_id = (select auth.uid()));

-- 답글: 글을 볼 수 있는 사람만 (shared_posts 의 규칙이 그대로 적용됨)
drop policy if exists "글을 볼 수 있으면 읽기" on public.replies;
create policy "글을 볼 수 있으면 읽기" on public.replies for select to authenticated
  using (exists (select 1 from public.shared_posts p where p.id = post_id));
drop policy if exists "글을 볼 수 있으면 내 이름으로 쓰기" on public.replies;
create policy "글을 볼 수 있으면 내 이름으로 쓰기" on public.replies for insert to authenticated
  with check (author_id = (select auth.uid())
              and exists (select 1 from public.shared_posts p where p.id = post_id));
drop policy if exists "쓴 사람만 고치기" on public.replies;
create policy "쓴 사람만 고치기" on public.replies for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
drop policy if exists "쓴 사람이나 글 주인이 지우기" on public.replies;
create policy "쓴 사람이나 글 주인이 지우기" on public.replies for delete to authenticated
  using (author_id = (select auth.uid())
         or exists (select 1 from public.shared_posts p where p.id = post_id and p.author_id = (select auth.uid())));

-- 접근 열기: 로그인한 사람(authenticated)에게만, 필요한 동작만. 로그인 안 한 사람(anon)은 아무것도 못 함
revoke all on public.profiles, public.friendships, public.invites, public.shared_posts, public.replies from anon, authenticated;
grant select, update (display_name)                 on public.profiles     to authenticated;
grant select, delete                                on public.friendships  to authenticated;
grant select, insert (expires_at), delete           on public.invites      to authenticated;
grant select, insert (local_entry_id, body, question_text), update (body, question_text, updated_at), delete
                                                    on public.shared_posts to authenticated;
grant select, insert (post_id, parent_id, body), update (body), delete
                                                    on public.replies      to authenticated;

revoke execute on function public.is_friend(uuid), public.invite_preview(text), public.accept_invite(text),
  public.handle_new_user(), public.check_reply_depth() from public, anon;
grant execute on function public.is_friend(uuid), public.invite_preview(text), public.accept_invite(text) to authenticated;
