-- =====================================================================
-- our-list：便條可以選主題紙（舞台、吐司、復古視窗）
-- 在 Supabase → SQL Editor 整份貼上，按 Run。按兩次也沒關係。
-- 需要先跑過 notes.sql。原本的便條都不會被改到。
-- =====================================================================

alter table public.notes drop constraint if exists notes_paper_check;
alter table public.notes add constraint notes_paper_check
  check (paper in ('yellow', 'pink', 'blue', 'green', 'stage', 'bread', 'retro'));

-- 讓 API 馬上認得
notify pgrst, 'reload schema';
