-- =====================================================================
-- our-list：Supabase 資料庫設定（v1）
-- 在 Supabase → SQL Editor 整份貼上，按 Run，只需要執行一次。
-- 執行前請先在 Authentication → Users 建好你們兩個人的帳號。
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 清單種類（lists）
--    之後要加新清單，只要在這張表新增一列，不用改資料表結構。
-- ---------------------------------------------------------------------
create table public.lists (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9_-]+$'),  -- 程式用的代號
  name        text not null,                                        -- 畫面上顯示的名字
  sort_order  int  not null default 0,                              -- 分頁排序
  created_at  timestamptz not null default now()
);

insert into public.lists (slug, name, sort_order) values
  ('shopping', '購物清單', 1),
  ('todo',     '待辦事項', 2);


-- ---------------------------------------------------------------------
-- 2. 清單項目（items）
-- ---------------------------------------------------------------------
create table public.items (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.lists(id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  done        boolean not null default false,
  done_at     timestamptz,                                           -- 打勾時間（自動填）
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index items_list_idx on public.items (list_id, done, created_at);

-- 打勾時自動記錄 done_at，取消打勾時清空
create or replace function public.set_done_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.done and (tg_op = 'INSERT' or not old.done) then
    new.done_at := now();
  elsif not new.done then
    new.done_at := null;
  end if;
  return new;
end;
$$;

create trigger items_set_done_at
  before insert or update of done on public.items
  for each row execute function public.set_done_at();


-- ---------------------------------------------------------------------
-- 3. 成員名單（members）
--    只有在這張表裡的帳號能讀寫清單。就算公開註冊不小心沒關，
--    陌生人註冊了也看不到任何資料。
-- ---------------------------------------------------------------------
create table public.members (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;


-- ---------------------------------------------------------------------
-- 4. 權限（Row Level Security）
-- ---------------------------------------------------------------------
alter table public.lists   enable row level security;
alter table public.items   enable row level security;
alter table public.members enable row level security;   -- 不開任何 policy = API 完全碰不到

create policy "members manage lists" on public.lists
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

create policy "members manage items" on public.items
  for all to authenticated
  using ((select public.is_member()))
  with check ((select public.is_member()));

revoke all on public.lists, public.items, public.members from anon;
revoke all on public.members from authenticated;
grant select, insert, update, delete on public.lists, public.items to authenticated;

revoke all on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;


-- ---------------------------------------------------------------------
-- 5. 即時同步（Realtime）
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.lists, public.items;


-- ---------------------------------------------------------------------
-- 6. Widget 用的唯讀密碼與函式（v2 才會用到，先建好）
-- ---------------------------------------------------------------------
create table public.app_secrets (
  name   text primary key,
  value  text not null
);
alter table public.app_secrets enable row level security;  -- 沒有 policy，API 讀不到
revoke all on public.app_secrets from anon, authenticated;

insert into public.app_secrets (name, value)
values ('widget', encode(extensions.gen_random_bytes(24), 'hex'));

-- 傳入正確密碼才回傳「還沒打勾」的項目
create or replace function public.widget_items(secret text)
returns table (list_slug text, list_name text, item_id uuid, title text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.slug, l.name, i.id, i.title, i.created_at
  from public.items i
  join public.lists l on l.id = i.list_id
  where not i.done
    and exists (
      select 1 from public.app_secrets s
      where s.name = 'widget' and s.value = widget_items.secret
    )
  order by l.sort_order, i.created_at;
$$;

revoke all on function public.widget_items(text) from public;
grant execute on function public.widget_items(text) to anon, authenticated;


-- ---------------------------------------------------------------------
-- 7. 每小時自動刪除打勾超過 24 小時的項目
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'clear-done-items',
  '0 * * * *',
  $$ delete from public.items where done and done_at < now() - interval '24 hours' $$
);


-- ---------------------------------------------------------------------
-- 8. 把目前已建立的帳號（你們兩個）加入成員名單
-- ---------------------------------------------------------------------
insert into public.members (user_id)
select id from auth.users
on conflict do nothing;
