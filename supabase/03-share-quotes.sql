-- 사유일기 3차: 책 문장도 책 정보와 함께 나누기
-- Supabase > SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮음. 비밀 키 없음.

alter table public.shared_posts add column if not exists quote_text text check (char_length(quote_text) <= 5000);
alter table public.shared_posts add column if not exists book_title text check (char_length(book_title) <= 200);
alter table public.shared_posts add column if not exists book_author text check (char_length(book_author) <= 200);
alter table public.shared_posts add column if not exists page text check (char_length(page) <= 40);

-- 문장만 나누고 내 생각은 비워 둘 수 있게: 본문은 문장이 있을 때만 비어도 됨
alter table public.shared_posts drop constraint if exists shared_posts_body_check;
alter table public.shared_posts drop constraint if exists shared_posts_body_or_quote;
alter table public.shared_posts add constraint shared_posts_body_or_quote
  check (char_length(body) <= 20000 and (char_length(body) >= 1 or char_length(coalesce(quote_text, '')) >= 1));

grant insert (quote_text, book_title, book_author, page), update (quote_text, book_title, book_author, page)
  on public.shared_posts to authenticated;
