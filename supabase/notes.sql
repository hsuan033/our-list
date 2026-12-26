-- =====================================================================
-- our-list：手繪便條（notes）
-- 在 Supabase → SQL Editor 整份貼上，按 Run。
-- 不會動到原本的清單；不小心按了兩次 Run 也沒關係。
-- 需要先跑過 schema.sql（會用到 is_member()）。
-- =====================================================================

-- strokes 存的是筆畫的座標（不是圖片），格式：
--   [{ "c": "#2a2623", "w": 10, "p": [x, y, x, y, ...] }, ...]   座標範圍 0–1000
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  paper       text  not null default 'yellow' check (paper in ('yellow', 'pink', 'blue', 'green', 'stage', 'bread', 'retro')),
  strokes     jsonb not null check (jsonb_typeof(strokes) = 'array' and char_length(strokes::text) <= 300000),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists notes_created_idx on public.notes (created_at desc);

-- 權限：跟清單一樣，只有 members 名單裡的人能用
alter table public.notes enable row level security;

drop policy if exists "members manage notes" on public.notes;
create policy "members manage notes" on public.notes
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

revoke all on public.notes from anon, authenticated;
grant select, insert, delete on public.notes to authenticated;

-- 即時同步
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notes'
  ) then
    alter publication supabase_realtime add table public.notes;
  end if;
end;
$$;

-- 讓 API 馬上認得新的資料表
notify pgrst, 'reload schema';
