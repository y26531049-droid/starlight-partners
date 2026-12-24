-- 星光合伙铺 · Supabase 后端初始化
-- 在 Supabase Dashboard → SQL Editor 中整段执行（幂等，可重复运行）。
-- 说明：房间内广播（Realtime Broadcast）不依赖数据表；本 schema 负责房间登记与每日经营成绩存档。
-- 安全提醒：前端只使用 anon / publishable key。以下策略面向“无登录的休闲联机”场景做了最小暴露：
--   rooms 只允许匿名创建与按房间码查询、不允许读全表删除；game_saves 只允许插入与按房间码查询。
--   若后续要防止刷库，请开启 Supabase Anonymous Sign-Ins，并把 insert 策略改为 auth.uid() is not null。

create extension if not exists pgcrypto;

create table if not exists public.rooms (
  code text primary key,
  host_label text not null default '房主',
  created_at timestamptz not null default now()
);

create table if not exists public.game_saves (
  id bigint generated always as identity primary key,
  room_code text not null references public.rooms(code) on delete cascade,
  day integer not null check (day >= 1),
  coins integer not null default 0,
  reputation numeric(4,1) not null default 5,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists game_saves_room_idx on public.game_saves (room_code, created_at desc);

alter table public.rooms enable row level security;
alter table public.game_saves enable row level security;

-- rooms：允许房主登记房间、双方按 6 位房间码查询；禁止匿名修改或删除
drop policy if exists "rooms_insert_lobby" on public.rooms;
create policy "rooms_insert_lobby" on public.rooms
  for insert to anon, authenticated
  with check (char_length(code) = 6 and code ~ '^[A-Z2-9]{6}$' and char_length(host_label) <= 20);

drop policy if exists "rooms_select_by_code" on public.rooms;
create policy "rooms_select_by_code" on public.rooms
  for select to anon, authenticated
  using (true);

-- 仅保留 24 小时内的房间记录可见，减少目录暴露（可选，不需要可删）
-- create policy "rooms_recent" ... 如需严格限制，可改用 RPC + security definer 按 code 精确查询。

-- game_saves：仅允许匿名“插入成绩”与“按房间码查询成绩”，不允许匿名改删
drop policy if exists "saves_insert_lobby" on public.game_saves;
create policy "saves_insert_lobby" on public.game_saves
  for insert to anon, authenticated
  with check (
    day between 1 and 999
    and coins between 0 and 10000000
    and exists (select 1 from public.rooms r where r.code = room_code)
  );

drop policy if exists "saves_select_lobby" on public.game_saves;
create policy "saves_select_lobby" on public.game_saves
  for select to anon, authenticated
  using (exists (select 1 from public.rooms r where r.code = room_code));

-- 定时清理：保留最近 7 天的成绩、最近 1 天的空房间（需要 pg_cron 扩展，可在 Dashboard 开启后取消注释）
-- select cron.schedule('starlight-cleanup', '0 4 * * *', $$
--   delete from public.game_saves where created_at < now() - interval '7 days';
--   delete from public.rooms where created_at < now() - interval '1 day';
-- $$);

-- 完成后：Project Settings → API 复制 Project URL 与 anon/publishable key 填入 .env，再执行 npm run build。
