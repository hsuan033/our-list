-- =====================================================================
-- our-list：讓 widget 讀得到最新的一張便條
-- 在 Supabase → SQL Editor 整份貼上，按 Run。按兩次也沒關係。
-- 需要先跑過 schema.sql 和 notes.sql。
-- =====================================================================

-- 傳入正確的 widget 密碼才會回傳，而且只能讀、只有最新一張
create or replace function public.widget_note(secret text)
returns table (note_id uuid, paper text, strokes jsonb, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.paper, n.strokes, n.created_at
  from public.notes n
  where exists (
    select 1 from public.app_secrets s
    where s.name = 'widget' and s.value = widget_note.secret
  )
  order by n.created_at desc
  limit 1;
$$;

revoke all on function public.widget_note(text) from public;
grant execute on function public.widget_note(text) to anon, authenticated;

-- 讓 API 馬上認得新的函式
notify pgrst, 'reload schema';
