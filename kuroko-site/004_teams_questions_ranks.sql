-- =====================================================================
-- KnB SR EU: миграция 004 (НЕ ВЫПОЛНЕНА, ждёт вашего разрешения).
-- Команды (одна на игрока), заявки, ранги (выдают только админы), вопросы и ответы.
-- Только добавляет новое: ничего не удаляет и не переписывает данные. Безопасна для повторного запуска.
-- Предполагает, что 001 применён (проверено по вашему отчёту). Заменяет сломанный 003 — 003 НЕ запускать.
-- Все записи в команды идут через функции (security definer): прямых прав на запись у пользователей нет.
-- =====================================================================

-- 1. Ранг в профиле. Менять может только админ (триггеры ниже), значения — только из списка
alter table public.profiles add column if not exists rank text;
alter table public.profiles drop constraint if exists profiles_rank_valid;
alter table public.profiles add constraint profiles_rank_valid check (rank is null or rank in ('Rookie Recruit V','Rookie Recruit IV','Rookie Recruit III','Rookie Recruit II','Rookie Recruit I','Rising Prodigy V','Rising Prodigy IV','Rising Prodigy III','Rising Prodigy II','Rising Prodigy I','Starting Star V','Starting Star IV','Starting Star III','Starting Star II','Starting Star I','Core Player V','Core Player IV','Core Player III','Core Player II','Core Player I','Team Leader V','Team Leader IV','Team Leader III','Team Leader II','Team Leader I','Ace Player V','Ace Player IV','Ace Player III','Ace Player II','Ace Player I','Uncrowned King','Hall Of Fame','Generation of Miracles','King Of Zone'));

create or replace function public.protect_profile() returns trigger language plpgsql as $$
begin
  if not public.is_admin() then new.banned := old.banned; new.rank := old.rank; end if;
  new.id := old.id; new.created_at := old.created_at;
  return new;
end $$;
create or replace function public.protect_profile_insert() returns trigger language plpgsql as $$
begin
  if not public.is_admin() then new.rank := null; end if;
  return new;
end $$;
drop trigger if exists trg_protect_profile_insert on public.profiles;
create trigger trg_protect_profile_insert before insert on public.profiles for each row execute function public.protect_profile_insert();

-- 2. Команды
create table if not exists public.teams(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  description text not null default '' check (char_length(description) <= 500),
  logo_id text not null default 'crown' check (logo_id ~ '^[a-z0-9_-]{1,30}$'),
  owner_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists teams_name_lower on public.teams(lower(name));

create table if not exists public.team_members(
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
-- Правило «одна команда на игрока» гарантирует сама база
create unique index if not exists team_members_one_team on public.team_members(user_id);

create table if not exists public.team_join_requests(
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);

-- 3. Вопросы и ответы (автор берётся из profiles, а не из текста клиента)
create table if not exists public.questions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 5 and 120),
  body text not null default '' check (char_length(body) <= 2000),
  tags text[] not null default '{}' check (cardinality(tags) <= 5),
  accepted_answer_id uuid,
  created_at timestamptz not null default now()
);
create table if not exists public.answers(
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists answers_question_idx on public.answers(question_id);

create or replace function public.qa_rate_limit() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'questions' and (select count(*) from public.questions where user_id = new.user_id and created_at > now() - interval '1 hour') >= 5
    then raise exception 'rate limit: max 5 questions per hour'; end if;
  if tg_table_name = 'answers' and (select count(*) from public.answers where user_id = new.user_id and created_at > now() - interval '1 hour') >= 20
    then raise exception 'rate limit: max 20 answers per hour'; end if;
  return new;
end $$;
create or replace function public.qa_protect() returns trigger language plpgsql as $$
begin
  new.user_id := old.user_id; new.created_at := old.created_at;
  if tg_table_name = 'answers' then new.question_id := old.question_id; end if;
  if tg_table_name = 'questions' and new.accepted_answer_id is not null
     and not exists (select 1 from public.answers a where a.id = new.accepted_answer_id and a.question_id = new.id)
    then raise exception 'accepted answer must belong to this question'; end if;
  return new;
end $$;
drop trigger if exists trg_q_rate on public.questions;
create trigger trg_q_rate before insert on public.questions for each row execute function public.qa_rate_limit();
drop trigger if exists trg_a_rate on public.answers;
create trigger trg_a_rate before insert on public.answers for each row execute function public.qa_rate_limit();
drop trigger if exists trg_q_protect on public.questions;
create trigger trg_q_protect before update on public.questions for each row execute function public.qa_protect();
drop trigger if exists trg_a_protect on public.answers;
create trigger trg_a_protect before update on public.answers for each row execute function public.qa_protect();

-- 4. Функции команд (вся логика прав — здесь, на сервере)
create or replace function public.create_team(p_name text, p_description text, p_logo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if exists (select 1 from profiles where id = auth.uid() and banned) then raise exception 'account restricted'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'you are already in a team'; end if;
  insert into teams(name, description, logo_id, owner_id) values (trim(p_name), coalesce(p_description,''), coalesce(p_logo,'crown'), auth.uid()) returning id into v;
  insert into team_members(team_id, user_id, role) values (v, auth.uid(), 'owner');
  return v;
end $$;

create or replace function public.request_join(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if exists (select 1 from profiles where id = auth.uid() and banned) then raise exception 'account restricted'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'you are already in a team'; end if;
  if not exists (select 1 from teams where id = p_team) then raise exception 'team not found'; end if;
  if (select count(*) from team_join_requests where user_id = auth.uid() and status = 'pending') >= 5 then raise exception 'too many pending requests'; end if;
  insert into team_join_requests(team_id, user_id) values (p_team, auth.uid())
    on conflict (team_id, user_id) do update set status = 'pending', created_at = now() where team_join_requests.status = 'rejected';
end $$;

create or replace function public.respond_request(p_request uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r team_join_requests%rowtype;
begin
  select * into r from team_join_requests where id = p_request and status = 'pending' for update;
  if not found then raise exception 'request not found'; end if;
  if not (exists (select 1 from teams where id = r.team_id and owner_id = auth.uid()) or is_admin()) then raise exception 'forbidden'; end if;
  if p_approve and not exists (select 1 from team_members where user_id = r.user_id) then
    insert into team_members(team_id, user_id, role) values (r.team_id, r.user_id, 'member');
    update team_join_requests set status = 'approved' where id = r.id;
    update team_join_requests set status = 'rejected' where user_id = r.user_id and status = 'pending' and id <> r.id;
  else
    update team_join_requests set status = 'rejected' where id = r.id;
  end if;
end $$;

create or replace function public.leave_team() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from team_members where user_id = auth.uid() and role = 'member';
  if not found then raise exception 'not a member, or you are the owner (delete the team instead)'; end if;
end $$;

create or replace function public.remove_member(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (exists (select 1 from teams where id = p_team and owner_id = auth.uid()) or is_admin()) then raise exception 'forbidden'; end if;
  delete from team_members where team_id = p_team and user_id = p_user and role = 'member';
end $$;

create or replace function public.delete_team(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (exists (select 1 from teams where id = p_team and owner_id = auth.uid()) or is_admin()) then raise exception 'forbidden'; end if;
  delete from teams where id = p_team;
end $$;

revoke all on function public.create_team(text,text,text), public.request_join(uuid), public.respond_request(uuid,boolean),
  public.leave_team(), public.remove_member(uuid,uuid), public.delete_team(uuid) from public, anon;
grant execute on function public.create_team(text,text,text), public.request_join(uuid), public.respond_request(uuid,boolean),
  public.leave_team(), public.remove_member(uuid,uuid), public.delete_team(uuid) to authenticated;

-- 5. RLS: читать всем; команды — менять только через функции выше (админ может напрямую); вопросы/ответы — только свои
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_join_requests enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;

drop policy if exists "teams read" on public.teams;            create policy "teams read" on public.teams for select using (true);
drop policy if exists "teams admin" on public.teams;           create policy "teams admin" on public.teams for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "members read" on public.team_members;   create policy "members read" on public.team_members for select using (true);
drop policy if exists "members admin" on public.team_members;  create policy "members admin" on public.team_members for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "requests read own or owner" on public.team_join_requests;
create policy "requests read own or owner" on public.team_join_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or exists (select 1 from public.teams t where t.id = team_id and t.owner_id = auth.uid()));

drop policy if exists "questions read" on public.questions;    create policy "questions read" on public.questions for select using (true);
drop policy if exists "questions insert own" on public.questions;
create policy "questions insert own" on public.questions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and not p.banned));
drop policy if exists "questions update own" on public.questions;
create policy "questions update own" on public.questions for update to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "questions delete own" on public.questions;
create policy "questions delete own" on public.questions for delete to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "answers read" on public.answers;        create policy "answers read" on public.answers for select using (true);
drop policy if exists "answers insert own" on public.answers;
create policy "answers insert own" on public.answers for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and not p.banned));
drop policy if exists "answers update own" on public.answers;
create policy "answers update own" on public.answers for update to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "answers delete own" on public.answers;
create policy "answers delete own" on public.answers for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- 6. GRANT (RLS всё равно ограничивает; на команды и заявки прямой записи у пользователей нет)
grant select on public.teams, public.team_members, public.questions, public.answers to anon, authenticated;
grant select on public.team_join_requests to authenticated;
grant insert, update, delete on public.teams, public.team_members, public.team_join_requests to authenticated; -- режет RLS (только is_admin)
grant insert, update, delete on public.questions, public.answers to authenticated;

-- 7. НЕОБЯЗАТЕЛЬНО (раскомментируйте только по своему решению): убрать лишние права TRUNCATE/REFERENCES/TRIGGER.
--    Меняет только права, данные не трогает; через API сайта эти права и так не используются.
-- revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Как выдать ранг (только админ, в SQL Editor): update public.profiles set rank = 'Ace Player III' where username = 'ИМЯ';
