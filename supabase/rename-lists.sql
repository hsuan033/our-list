-- 把清單改成英文名稱，並新增「Date ideas」清單。
-- 在 Supabase → SQL Editor 貼上整段執行一次即可；重複執行也不會出錯。
-- 只改顯示名稱和順序，slug（程式和 widget 參數用的代號）不變，裡面的項目也不會動。

update public.lists set name = 'Shopping', sort_order = 1 where slug = 'shopping';
update public.lists set name = 'To do',    sort_order = 2 where slug = 'todo';

insert into public.lists (slug, name, sort_order)
values ('date-ideas', 'Date ideas', 3)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;
