-- =====================================================================
-- KnB SR EU: миграция 003. Команды, заявки, вопросы, расширенные профили.
-- Безопасна для повторного запуска, ничего не удаляет.
-- Supabase -> SQL Editor -> вставить целиком -> Run.
-- =====================================================================

-- GRANT для новых таблиц
grant usage on schema public to anon, authenticated;

-- 1. Расширенные поля профиля: ранг, команда, дискорд, био
alter table public.profiles add column if not exists rank text;
alter table public.profiles add column if not exists team_id uuid references public.teams(id) on delete set null;
alter table public.profiles add column if not exists discord text;
alter table public.profiles add column if not exists bio text check (char_length(bio) <= 500);

-- 2. Команды
create table if not exists public.teams(
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 40),
  description text not null default '' check (char_length(description) <= 500),
  logo_id text not null default 'crown',
  owner_id uuid not null references auth.users on delete cascade,
  created_at timestamptz default now()
);
create index if not exists teams_owner_idx on public.teams(owner_id);

-- 3. Участники команд
create table if not exists public.team_members(
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz default now(),
  unique(team_id, user_id)
);
create index if not exists team_members_team_idx on public.team_members(team_id);
create index if not exists team_members_user_idx on public.team_members(user_id);

-- 4. Заявки на вступление
create table if not exists public.team_join_requests(
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz default now(),
  unique(team_id, user_id)
);
create index if not exists team_requests_team_idx on public.team_join_requests(team_id);
create index if not exists team_requests_user_idx on public.team_join_requests(user_id);

-- 5. Вопросы (Q&A)
create table if not exists public.questions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  username text not null,
  question text not null check (char_length(question) between 3 and 500),
  answer text,
  answered_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists questions_created_idx on public.questions(created_at desc);

-- 6. RLS
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_join_requests enable row level security;
alter table public.questions enable row level security;

drop policy if exists "teams read" on public.teams;
create policy "teams read" on public.teams for select using(true);
drop policy if exists "teams write owner" on public.teams;
create policy "teams write owner" on public.teams for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists "teams admin" on public.teams;
create policy "teams admin" on public.teams for all using(public.is_admin()) with check(public.is_admin());

drop policy if exists "members read" on public.team_members;
create policy "members read" on public.team_members for select using(true);
drop policy if exists "members write own" on public.team_members;
create policy "members write own" on public.team_members for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "members admin" on public.team_members;
create policy "members admin" on public.team_members for all using(public.is_admin()) with check(public.is_admin());

drop policy if exists "requests read" on public.team_join_requests;
create policy "requests read" on public.team_join_requests for select using(true);
drop policy if exists "requests send own" on public.team_join_requests;
create policy "requests send own" on public.team_join_requests for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "requests respond owner/admin" on public.team_join_requests;
create policy "requests respond owner/admin" on public.team_join_requests for update to authenticated using(
  exists(select 1 from public.teams where id=team_id and owner_id=auth.uid()) or public.is_admin()
) with check(
  exists(select 1 from public.teams where id=team_id and owner_id=auth.uid()) or public.is_admin()
);

drop policy if exists "questions read" on public.questions;
create policy "questions read" on public.questions for select using(true);
drop policy if exists "questions write own" on public.questions;
create policy "questions write own" on public.questions for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "questions answer owner" on public.questions;
create policy "questions answer owner" on public.questions for update to authenticated using(user_id=auth.uid() or public.is_admin()) with check(user_id=auth.uid() or public.is_admin());

-- 7. GRANT
grant select on public.teams, public.team_members, public.team_join_requests, public.questions to anon, authenticated;
grant insert, update, delete on public.teams, public.team_members, public.team_join_requests, public.questions to authenticated;

-- 8. Storage: уже создано в 001 (avatars, banners) — проверим и дополним лимиты
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,2097152,array['image/png','image/jpeg','image/webp']),
 ('banners','banners',true,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
update storage.buckets set file_size_limit=8388608, allowed_mime_types=array['image/png','image/jpeg','image/webp'] where id='site';
