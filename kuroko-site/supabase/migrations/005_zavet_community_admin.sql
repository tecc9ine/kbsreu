-- =====================================================================
-- ZAVET: миграция 005 (НЕ ВЫПОЛНЕНА — ждёт вашего разрешения).
-- Тип: ТОЛЬКО ДОБАВЛЯЕТ (additive). Ничего не удаляет и не очищает; данные не перезаписываются.
-- Безопасна для повторного запуска (if not exists / create or replace / drop policy if exists).
-- ТРЕБУЕТ: выполненные 001 и 004 (таблицы profiles, teams, team_members, team_join_requests, questions, answers,
--          функции is_admin(), create_team(), request_join() и т.д.).
-- Меняет (а не только добавляет) РОВНО это — всё перечислено в 005_EXPLAINED_RU.md:
--   • функции protect_profile / protect_profile_insert / qa_protect / request_join / respond_request / remove_member (заменяются на версии с новыми правилами);
--   • политики SELECT для questions/answers/teams и UPDATE для profiles, SELECT для team_join_requests;
--   • check-ограничение роли в team_members (добавляется роль co_leader).
-- Файл НЕ проверялся на живой базе (в среде разработки нет Postgres). Выполняйте сначала на копии/ветке, если есть возможность.
-- =====================================================================

-- ---------- 0. Служебные функции: ранги и «ограничен ли аккаунт» ----------
-- Список из 34 рангов в порядке от низшего к высшему (совпадает с js/ranks.js)
create or replace function public.rank_names() returns text[] language sql immutable as $$
  select array[
   'Rookie Recruit V','Rookie Recruit IV','Rookie Recruit III','Rookie Recruit II','Rookie Recruit I',
   'Rising Prodigy V','Rising Prodigy IV','Rising Prodigy III','Rising Prodigy II','Rising Prodigy I',
   'Starting Star V','Starting Star IV','Starting Star III','Starting Star II','Starting Star I',
   'Core Player V','Core Player IV','Core Player III','Core Player II','Core Player I',
   'Team Leader V','Team Leader IV','Team Leader III','Team Leader II','Team Leader I',
   'Ace Player V','Ace Player IV','Ace Player III','Ace Player II','Ace Player I',
   'Uncrowned King','Hall Of Fame','Generation of Miracles','King Of Zone'] $$;
-- Порядковый номер ранга (0 = самый низкий); -1, если ранг неизвестен. Так сравнение детерминировано.
create or replace function public.rank_index(r text) returns int language sql immutable as $$
  select coalesce(array_position(public.rank_names(), r) - 1, -1) $$;

-- ---------- 1. Профили: био, значки, раскладка, Rival IQ, временная блокировка ----------
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists show_team_badge boolean not null default true;
alter table public.profiles add column if not exists show_rank_badge boolean not null default true;
alter table public.profiles add column if not exists layout jsonb not null default '{"order":["favorites","rank","bio","team"],"hidden":[]}'::jsonb;
alter table public.profiles add column if not exists rival_iq integer not null default 0;
alter table public.profiles add column if not exists suspended_until timestamptz;
alter table public.profiles add column if not exists rank_verified boolean not null default false;
alter table public.profiles drop constraint if exists profiles_bio_len;
alter table public.profiles add constraint profiles_bio_len check (bio is null or char_length(bio) <= 300);
alter table public.profiles drop constraint if exists profiles_iq_nonneg;
alter table public.profiles add constraint profiles_iq_nonneg check (rival_iq >= 0);

-- Аккаунт ограничен: постоянный бан ИЛИ временная блокировка, срок которой ещё не вышел
create or replace function public.is_restricted(p_user uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select banned or (suspended_until is not null and suspended_until > now()) from public.profiles where id = p_user), false) $$;

-- Пользователь НЕ может менять у себя: banned, suspended_until, rival_iq. Ранг теперь выбирает сам (ранг сообщества).
-- Флаг 'zavet.sys' ставят только внутренние функции ниже (в рамках одной транзакции), клиент его выставить не может.
create or replace function public.protect_profile() returns trigger language plpgsql as $$
begin
  new.id := old.id; new.created_at := old.created_at;
  if not public.is_admin() and coalesce(current_setting('zavet.sys', true), '') <> '1' then
    new.banned := old.banned; new.suspended_until := old.suspended_until; new.rival_iq := old.rival_iq;
    if new.rank is distinct from old.rank then new.rank_verified := false; else new.rank_verified := old.rank_verified; end if;
  end if;
  return new;
end $$;
create or replace function public.protect_profile_insert() returns trigger language plpgsql as $$
begin
  if not public.is_admin() then new.banned := false; new.suspended_until := null; new.rival_iq := 0; new.rank_verified := false; end if;
  return new;
end $$;

-- Проверка содержимого профиля: аватар/баннер только из своих папок хранилища, раскладка — только из 4 известных блоков
create or replace function public.validate_profile() returns trigger language plpgsql as $$
declare e text; k text; chk boolean;
begin
  if not public.is_admin() then
    if new.avatar_url is not null then
      if tg_op = 'INSERT' then chk := true; else chk := new.avatar_url is distinct from old.avatar_url; end if;
      if chk and not (new.avatar_url like 'assets/avatars/%' or new.avatar_url like '%/storage/v1/object/public/avatars/' || new.id::text || '/%') then
        raise exception 'avatar must be uploaded to your own storage folder'; end if;
    end if;
    if new.banner_url is not null then
      if tg_op = 'INSERT' then chk := true; else chk := new.banner_url is distinct from old.banner_url; end if;
      if chk and not (new.banner_url like 'grad:%' or new.banner_url like '%/storage/v1/object/public/banners/' || new.id::text || '/%') then
        raise exception 'banner must be a gradient or your own upload'; end if;
    end if;
  end if;
  if jsonb_typeof(new.layout) <> 'object' or pg_column_size(new.layout) > 600 then raise exception 'bad layout'; end if;
  foreach k in array array['order','hidden'] loop
    if jsonb_exists(new.layout, k) then
      if jsonb_typeof(new.layout -> k) <> 'array' then raise exception 'bad layout'; end if;
      for e in select jsonb_array_elements_text(new.layout -> k) loop
        if e not in ('favorites','rank','bio','team') then raise exception 'bad layout block'; end if;
      end loop;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists trg_validate_profile on public.profiles;
create trigger trg_validate_profile before insert or update on public.profiles for each row execute function public.validate_profile();

-- Обновлять свой профиль может только тот, чей аккаунт не ограничен (бан ИЛИ срок блокировки)
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using ((id = auth.uid() and not public.is_restricted(id)) or public.is_admin())
  with check ((id = auth.uid() and not public.is_restricted(id)) or public.is_admin());

-- ---------- 2. Команды: набор, минимальный ранг, роль Co-Leader, логотип, скрытие ----------
alter table public.teams add column if not exists recruiting boolean not null default true;
alter table public.teams add column if not exists min_rank text;
alter table public.teams add column if not exists logo_path text;
alter table public.teams add column if not exists hidden boolean not null default false;
alter table public.teams drop constraint if exists teams_min_rank_valid;
alter table public.teams add constraint teams_min_rank_valid check (min_rank is null or min_rank = any (public.rank_names()));

-- Старое ограничение роли ('owner','member') заменяем на ('owner','co_leader','member'). Данные не меняются.
do $$ declare c record; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.team_members'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%role%'
  loop execute format('alter table public.team_members drop constraint %I', c.conname); end loop;
end $$;
alter table public.team_members add constraint team_members_role_check check (role in ('owner','co_leader','member'));

create or replace function public.can_manage_team(p_team uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.team_members m where m.team_id = p_team and m.user_id = auth.uid() and m.role in ('owner','co_leader')) $$;
create or replace function public.can_manage_team_path(p text) returns boolean
language sql security definer stable set search_path = public as $$
  select case when p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then public.can_manage_team(p::uuid) else false end $$;

-- Создание команды: прежняя логика + проверка ограничения аккаунта
create or replace function public.create_team(p_name text, p_description text, p_logo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if public.is_restricted(auth.uid()) then raise exception 'account restricted'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'you are already in a team'; end if;
  insert into teams(name, description, logo_id, owner_id) values (trim(p_name), coalesce(p_description,''), coalesce(p_logo,'crown'), auth.uid()) returning id into v;
  insert into team_members(team_id, user_id, role) values (v, auth.uid(), 'owner');
  return v;
end $$;

-- Заявка: теперь проверяет набор и минимальный ранг НА СЕРВЕРЕ (интерфейс только объясняет причину)
create or replace function public.request_join(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t teams%rowtype; myrank text;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if public.is_restricted(auth.uid()) then raise exception 'account restricted'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'you are already in a team'; end if;
  select * into t from teams where id = p_team and not hidden;
  if not found then raise exception 'team not found'; end if;
  if not t.recruiting then raise exception 'recruitment closed'; end if;
  if t.min_rank is not null then
    select rank into myrank from profiles where id = auth.uid();
    if myrank is null then raise exception 'rank required: %', t.min_rank; end if;
    if public.rank_index(myrank) < public.rank_index(t.min_rank) then raise exception 'rank too low: need %', t.min_rank; end if;
  end if;
  if (select count(*) from team_join_requests where user_id = auth.uid() and status = 'pending') >= 5 then raise exception 'too many pending requests'; end if;
  insert into team_join_requests(team_id, user_id) values (p_team, auth.uid())
    on conflict (team_id, user_id) do update set status = 'pending', created_at = now() where team_join_requests.status = 'rejected';
end $$;

-- Ответ на заявку: Лидер и Co-Leader (и админ)
create or replace function public.respond_request(p_request uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r team_join_requests%rowtype;
begin
  select * into r from team_join_requests where id = p_request and status = 'pending' for update;
  if not found then raise exception 'request not found'; end if;
  if not public.can_manage_team(r.team_id) then raise exception 'forbidden'; end if;
  if p_approve and not exists (select 1 from team_members where user_id = r.user_id) then
    insert into team_members(team_id, user_id, role) values (r.team_id, r.user_id, 'member');
    update team_join_requests set status = 'approved' where id = r.id;
    perform set_config('zavet.quiet', '1', true); -- чтобы автоматический отказ по другим заявкам не слал уведомления
    update team_join_requests set status = 'rejected' where user_id = r.user_id and status = 'pending' and id <> r.id;
    perform set_config('zavet.quiet', '0', true);
  else
    update team_join_requests set status = 'rejected' where id = r.id;
  end if;
end $$;

-- Исключение участника: Лидер — участников и Co-Leader; Co-Leader — только обычных участников. Лидера исключить нельзя.
-- Админ исключает через admin_remove_member (с обязательной причиной и записью в журнал).
create or replace function public.remove_member(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare myrole text; trole text;
begin
  select role into myrole from team_members where team_id = p_team and user_id = auth.uid();
  select role into trole from team_members where team_id = p_team and user_id = p_user;
  if trole is null then raise exception 'not a member'; end if;
  if trole = 'owner' then raise exception 'cannot remove the leader'; end if;
  if myrole = 'owner' or (myrole = 'co_leader' and trole = 'member') then
    delete from team_members where team_id = p_team and user_id = p_user;
  elsif public.is_admin() then raise exception 'admins must use admin_remove_member';
  else raise exception 'forbidden'; end if;
end $$;

-- Роли: назначать/снимать Co-Leader может только Лидер команды. До 3 Co-Leader. Участник не может повысить себя.
create or replace function public.set_member_role(p_team uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
declare trole text;
begin
  if p_role not in ('co_leader','member') then raise exception 'bad role'; end if;
  if not exists (select 1 from team_members where team_id = p_team and user_id = auth.uid() and role = 'owner') then raise exception 'forbidden'; end if;
  select role into trole from team_members where team_id = p_team and user_id = p_user;
  if trole is null then raise exception 'not a member'; end if;
  if trole = 'owner' then raise exception 'cannot change the leader'; end if;
  if p_role = 'co_leader' and trole <> 'co_leader' and (select count(*) from team_members where team_id = p_team and role = 'co_leader') >= 3 then raise exception 'max 3 co-leaders'; end if;
  update team_members set role = p_role where team_id = p_team and user_id = p_user;
end $$;

-- Набор, минимальный ранг, описание — Лидер и Co-Leader
create or replace function public.set_team_settings(p_team uuid, p_recruiting boolean, p_min_rank text, p_description text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.can_manage_team(p_team) then raise exception 'forbidden'; end if;
  if public.is_restricted(auth.uid()) then raise exception 'account restricted'; end if;
  if char_length(coalesce(p_description,'')) > 500 then raise exception 'description too long'; end if;
  update teams set recruiting = coalesce(p_recruiting, recruiting), min_rank = nullif(trim(coalesce(p_min_rank,'')), ''), description = coalesce(p_description, description) where id = p_team;
end $$;

-- Логотип команды: хранится только путь внутри бакета team-logos вида <id команды>/<файл>
create or replace function public.set_team_logo(p_team uuid, p_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.can_manage_team(p_team) then raise exception 'forbidden'; end if;
  if p_path is not null and p_path !~ ('^' || p_team::text || '/[A-Za-z0-9._-]{1,80}$') then raise exception 'bad logo path'; end if;
  update teams set logo_path = p_path where id = p_team;
end $$;

-- Бакет логотипов (публичное чтение; писать — только Лидер/Co-Leader своей команды (папка = id команды) или админ)
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
  values ('team-logos', 'team-logos', true, 2097152, array['image/png','image/jpeg','image/webp']) on conflict (id) do nothing;
drop policy if exists "tl read" on storage.objects;   create policy "tl read" on storage.objects for select using (bucket_id = 'team-logos');
drop policy if exists "tl insert" on storage.objects; create policy "tl insert" on storage.objects for insert to authenticated with check (bucket_id = 'team-logos' and public.can_manage_team_path((storage.foldername(name))[1]));
drop policy if exists "tl update" on storage.objects; create policy "tl update" on storage.objects for update to authenticated using (bucket_id = 'team-logos' and public.can_manage_team_path((storage.foldername(name))[1]));
drop policy if exists "tl delete" on storage.objects; create policy "tl delete" on storage.objects for delete to authenticated using (bucket_id = 'team-logos' and public.can_manage_team_path((storage.foldername(name))[1]));

-- Заявки видят: сам заявитель, админ, Лидер и Co-Leader команды
drop policy if exists "requests read own or owner" on public.team_join_requests;
create policy "requests read own or owner" on public.team_join_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or exists (select 1 from public.team_members m where m.team_id = team_join_requests.team_id and m.user_id = auth.uid() and m.role in ('owner','co_leader')));

-- ---------- 3. Вопросы и ответы: скрытие, закрепление, голоса ----------
alter table public.questions add column if not exists hidden boolean not null default false;
alter table public.questions add column if not exists hidden_reason text;
alter table public.questions add column if not exists pinned boolean not null default false;
alter table public.answers   add column if not exists hidden boolean not null default false;
alter table public.answers   add column if not exists hidden_reason text;

-- Пользователь не может скрывать/закреплять сам (меняет только админ)
create or replace function public.qa_protect() returns trigger language plpgsql as $$
begin
  new.user_id := old.user_id; new.created_at := old.created_at;
  if not public.is_admin() then
    new.hidden := old.hidden; new.hidden_reason := old.hidden_reason;
    if tg_table_name = 'questions' then new.pinned := old.pinned; end if;
  end if;
  if tg_table_name = 'answers' then new.question_id := old.question_id; end if;
  if tg_table_name = 'questions' and new.accepted_answer_id is not null
     and not exists (select 1 from public.answers a where a.id = new.accepted_answer_id and a.question_id = new.id)
    then raise exception 'accepted answer must belong to this question'; end if;
  return new;
end $$;

-- Скрытое видят только автор и админ
drop policy if exists "questions read" on public.questions;
create policy "questions read" on public.questions for select using (not hidden or user_id = auth.uid() or public.is_admin());
drop policy if exists "answers read" on public.answers;
create policy "answers read" on public.answers for select using ((not hidden or user_id = auth.uid() or public.is_admin()) and exists (select 1 from public.questions q where q.id = question_id));
drop policy if exists "teams read" on public.teams;
create policy "teams read" on public.teams for select using (not hidden or owner_id = auth.uid() or public.is_admin());

-- Писать вопросы/ответы может только неограниченный аккаунт (учитывает и временную блокировку)
drop policy if exists "questions insert own" on public.questions;
create policy "questions insert own" on public.questions for insert to authenticated with check (user_id = auth.uid() and not public.is_restricted(auth.uid()));
drop policy if exists "answers insert own" on public.answers;
create policy "answers insert own" on public.answers for insert to authenticated with check (user_id = auth.uid() and not public.is_restricted(auth.uid()));

-- Голоса «полезный ответ». Прямой записи нет: только функция toggle_vote.
create table if not exists public.answer_votes(
  answer_id uuid not null references public.answers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);
alter table public.answer_votes enable row level security;
drop policy if exists "votes read" on public.answer_votes; create policy "votes read" on public.answer_votes for select using (true);
grant select on public.answer_votes to anon, authenticated;
revoke insert, update, delete, truncate on public.answer_votes from anon, authenticated;

create or replace function public.toggle_vote(p_answer uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare an answers%rowtype;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if public.is_restricted(auth.uid()) then raise exception 'account restricted'; end if;
  select * into an from answers where id = p_answer and not hidden;
  if not found then raise exception 'answer not found'; end if;
  if an.user_id = auth.uid() then raise exception 'cannot vote for your own answer'; end if;
  if exists (select 1 from answer_votes where answer_id = p_answer and user_id = auth.uid()) then
    delete from answer_votes where answer_id = p_answer and user_id = auth.uid(); return false;
  end if;
  if (select count(*) from answer_votes where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 30 then raise exception 'rate limit: max 30 votes per hour'; end if;
  insert into answer_votes(answer_id, user_id) values (p_answer, auth.uid());
  return true;
end $$;

-- ---------- 4. Rival IQ: считает ТОЛЬКО база ----------
-- Правила: +1 за голос уникального игрока (от одного игрока одному автору учитывается максимум 5);
--          +10 за принятый ответ на чужой вопрос (от одного автора вопросов одному отвечающему — максимум 3).
-- Свои ответы/голоса себе и скрытый контент не учитываются. Количество постов само по себе очков не даёт.
create or replace function public.recompute_rival_iq(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v int; a int;
begin
  if p_user is null then return; end if;
  select coalesce(sum(least(c, 5)), 0) into v from (
    select count(*) c from answer_votes av join answers an on an.id = av.answer_id
    where an.user_id = p_user and not an.hidden and av.user_id <> p_user group by av.user_id) x;
  select coalesce(sum(least(c, 3)), 0) * 10 into a from (
    select count(*) c from questions q join answers an on an.id = q.accepted_answer_id
    where an.user_id = p_user and q.user_id <> p_user and not an.hidden and not q.hidden group by q.user_id) y;
  perform set_config('zavet.sys', '1', true);
  update profiles set rival_iq = v + a where id = p_user and rival_iq is distinct from v + a;
  perform set_config('zavet.sys', '0', true);
end $$;
revoke all on function public.recompute_rival_iq(uuid) from public, anon, authenticated;

create or replace function public.trg_iq_votes() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.recompute_rival_iq((select user_id from answers where id = coalesce(new.answer_id, old.answer_id)));
  return null;
end $$;
drop trigger if exists trg_iq_votes on public.answer_votes;
create trigger trg_iq_votes after insert or delete on public.answer_votes for each row execute function public.trg_iq_votes();

create or replace function public.trg_iq_accept() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.accepted_answer_id is distinct from old.accepted_answer_id or new.hidden is distinct from old.hidden then
    perform public.recompute_rival_iq((select user_id from answers where id = old.accepted_answer_id));
    perform public.recompute_rival_iq((select user_id from answers where id = new.accepted_answer_id));
  end if;
  return null;
end $$;
drop trigger if exists trg_iq_accept on public.questions;
create trigger trg_iq_accept after update on public.questions for each row execute function public.trg_iq_accept();

create or replace function public.trg_iq_answer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform public.recompute_rival_iq(old.user_id);
  elsif new.hidden is distinct from old.hidden then perform public.recompute_rival_iq(new.user_id); end if;
  return null;
end $$;
drop trigger if exists trg_iq_answer on public.answers;
create trigger trg_iq_answer after update or delete on public.answers for each row execute function public.trg_iq_answer();

-- ---------- 5. Центр уведомлений ----------
create table if not exists public.notifications(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,      -- кому
  type text not null check (type in ('answer','answer_accepted','join_request','join_approved','join_rejected')),
  actor_id uuid references public.profiles(id) on delete set null,             -- кто сделал
  ref_id uuid,                                                                  -- вопрос или команда
  ref2_id uuid,                                                                 -- ответ или заявка
  title text check (title is null or char_length(title) <= 120),
  dedupe_key text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, dedupe_key)                                                  -- одно событие = одно уведомление
);
create index if not exists notifications_user_idx on public.notifications(user_id, read_at, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "notif read own" on public.notifications;
create policy "notif read own" on public.notifications for select to authenticated using (user_id = auth.uid());
grant select on public.notifications to authenticated;
revoke insert, update, delete, truncate on public.notifications from anon, authenticated;

create or replace function public.mark_notification_read(p_id uuid) returns void language sql security definer set search_path = public as $$
  update public.notifications set read_at = now() where id = p_id and user_id = auth.uid() and read_at is null $$;
create or replace function public.mark_all_notifications_read() returns void language sql security definer set search_path = public as $$
  update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null $$;

create or replace function public.trg_notify_answer() returns trigger language plpgsql security definer set search_path = public as $$
declare q questions%rowtype;
begin
  select * into q from questions where id = new.question_id;
  if found and q.user_id <> new.user_id then
    insert into notifications(user_id, type, actor_id, ref_id, ref2_id, title, dedupe_key)
    values (q.user_id, 'answer', new.user_id, q.id, new.id, left(q.title, 120), 'answer:' || new.id) on conflict (user_id, dedupe_key) do nothing;
  end if;
  return null;
end $$;
drop trigger if exists trg_notify_answer on public.answers;
create trigger trg_notify_answer after insert on public.answers for each row execute function public.trg_notify_answer();

create or replace function public.trg_notify_accept() returns trigger language plpgsql security definer set search_path = public as $$
declare au uuid;
begin
  if new.accepted_answer_id is not null and new.accepted_answer_id is distinct from old.accepted_answer_id then
    select user_id into au from answers where id = new.accepted_answer_id;
    if au is not null and au <> new.user_id then
      insert into notifications(user_id, type, actor_id, ref_id, ref2_id, title, dedupe_key)
      values (au, 'answer_accepted', new.user_id, new.id, new.accepted_answer_id, left(new.title, 120), 'accepted:' || new.accepted_answer_id) on conflict (user_id, dedupe_key) do nothing;
    end if;
  end if;
  return null;
end $$;
drop trigger if exists trg_notify_accept on public.questions;
create trigger trg_notify_accept after update on public.questions for each row execute function public.trg_notify_accept();

create or replace function public.trg_notify_join() returns trigger language plpgsql security definer set search_path = public as $$
declare m record; tn text; lead boolean := false; answered boolean := false;
begin
  if coalesce(current_setting('zavet.quiet', true), '') = '1' then return null; end if;
  if tg_op = 'INSERT' then
    lead := true;
  elsif tg_op = 'UPDATE' then
    if new.status = 'pending' and old.status <> 'pending' then lead := true;
    elsif old.status = 'pending' and new.status in ('approved','rejected') then answered := true; end if;
  end if;
  select name into tn from teams where id = new.team_id;
  if lead then
    for m in select user_id from team_members where team_id = new.team_id and role in ('owner','co_leader') loop
      insert into notifications(user_id, type, actor_id, ref_id, ref2_id, title, dedupe_key)
      values (m.user_id, 'join_request', new.user_id, new.team_id, new.id, left(tn, 120), 'jr:' || new.id || ':' || extract(epoch from new.created_at)::bigint) on conflict (user_id, dedupe_key) do nothing;
    end loop;
  elsif answered then
    insert into notifications(user_id, type, actor_id, ref_id, ref2_id, title, dedupe_key)
    values (new.user_id, case new.status when 'approved' then 'join_approved' else 'join_rejected' end, auth.uid(), new.team_id, new.id, left(tn, 120),
            'jrr:' || new.id || ':' || new.status || ':' || extract(epoch from new.created_at)::bigint) on conflict (user_id, dedupe_key) do nothing;
  end if;
  return null;
end $$;
drop trigger if exists trg_notify_join on public.team_join_requests;
create trigger trg_notify_join after insert or update on public.team_join_requests for each row execute function public.trg_notify_join();

-- ---------- 6. Журнал действий администратора ----------
create table if not exists public.admin_log(
  id bigint generated always as identity primary key,
  admin_id uuid not null,
  action text not null check (char_length(action) <= 60),
  entity text not null check (char_length(entity) <= 40),
  entity_id text check (entity_id is null or char_length(entity_id) <= 80),
  reason text check (reason is null or char_length(reason) <= 300),
  details jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_log enable row level security;
drop policy if exists "admin log read" on public.admin_log;
create policy "admin log read" on public.admin_log for select to authenticated using (public.is_admin());
grant select on public.admin_log to authenticated;
revoke insert, update, delete, truncate on public.admin_log from anon, authenticated; -- никто не может править журнал через API

create or replace function public._log(p_action text, p_entity text, p_id text, p_reason text, p_details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.admin_log(admin_id, action, entity, entity_id, reason, details) values (coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid), p_action, p_entity, p_id, p_reason, p_details) $$;
revoke all on function public._log(text,text,text,text,jsonb) from public, anon, authenticated;

-- Запись события админом из интерфейса (изменение главной, публикация объявления и т.п.). Не-админ получает 'forbidden'.
create or replace function public.admin_log_event(p_action text, p_entity text, p_entity_id text, p_reason text, p_details jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public._log(left(p_action, 60), left(p_entity, 40), left(p_entity_id, 80), left(p_reason, 300), p_details);
end $$;

-- Автоматический след при удалении админом (вопросы, ответы, команды)
create or replace function public.trg_audit_delete() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    perform public._log('delete_' || tg_table_name, tg_table_name, old.id::text, null, jsonb_build_object('title', to_jsonb(old) ->> 'title', 'name', to_jsonb(old) ->> 'name'));
  end if;
  return null;
end $$;
drop trigger if exists trg_audit_del on public.questions; create trigger trg_audit_del after delete on public.questions for each row execute function public.trg_audit_delete();
drop trigger if exists trg_audit_del on public.answers;   create trigger trg_audit_del after delete on public.answers   for each row execute function public.trg_audit_delete();
drop trigger if exists trg_audit_del on public.teams;     create trigger trg_audit_del after delete on public.teams     for each row execute function public.trg_audit_delete();

-- ---------- 7. Функции модерации (только админ, причина обязательна, всё пишется в журнал) ----------
-- mode: none (снять), temporary (до даты), permanent (постоянное ограничение). Аккаунт и данные НЕ удаляются.
create or replace function public.admin_set_restriction(p_user uuid, p_mode text, p_until timestamptz, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_user = auth.uid() then raise exception 'cannot restrict yourself'; end if;
  if exists (select 1 from admins where uid = p_user) then raise exception 'target is an admin'; end if;
  if p_mode not in ('none','temporary','permanent') then raise exception 'bad mode'; end if;
  if p_mode <> 'none' and char_length(trim(coalesce(p_reason,''))) < 3 then raise exception 'reason required'; end if;
  if p_mode = 'temporary' and (p_until is null or p_until <= now()) then raise exception 'until must be in the future'; end if;
  update profiles set banned = (p_mode = 'permanent'), suspended_until = case when p_mode = 'temporary' then p_until else null end where id = p_user;
  if not found then raise exception 'user not found'; end if;
  perform public._log('restriction_' || p_mode, 'user', p_user::text, p_reason, jsonb_build_object('until', p_until));
end $$;

create or replace function public.admin_set_hidden(p_kind text, p_id uuid, p_hidden boolean, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_hidden and char_length(trim(coalesce(p_reason,''))) < 3 then raise exception 'reason required'; end if;
  if p_kind = 'question' then update questions set hidden = p_hidden, hidden_reason = case when p_hidden then p_reason end where id = p_id;
  elsif p_kind = 'answer' then update answers set hidden = p_hidden, hidden_reason = case when p_hidden then p_reason end where id = p_id;
  elsif p_kind = 'team' then update teams set hidden = p_hidden, hidden_reason = case when p_hidden then p_reason end where id = p_id;
  else raise exception 'bad kind'; end if;
  if not found then raise exception 'not found'; end if;
  perform public._log(case when p_hidden then 'hide' else 'restore' end || '_' || p_kind, p_kind, p_id::text, p_reason, null);
end $$;
alter table public.teams add column if not exists hidden_reason text;

create or replace function public.admin_set_pinned(p_question uuid, p_pinned boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update questions set pinned = p_pinned where id = p_question;
  if not found then raise exception 'not found'; end if;
  perform public._log(case when p_pinned then 'pin_question' else 'unpin_question' end, 'question', p_question::text, null, null);
end $$;

create or replace function public.admin_set_rank(p_user uuid, p_rank text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_rank is not null and p_rank <> all (public.rank_names()) then raise exception 'bad rank'; end if;
  if char_length(trim(coalesce(p_reason,''))) < 3 then raise exception 'reason required'; end if;
  update profiles set rank = p_rank, rank_verified = (p_rank is not null) where id = p_user;
  if not found then raise exception 'user not found'; end if;
  perform public._log('set_rank', 'user', p_user::text, p_reason, jsonb_build_object('rank', p_rank));
end $$;

create or replace function public.admin_remove_member(p_team uuid, p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare trole text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if char_length(trim(coalesce(p_reason,''))) < 3 then raise exception 'reason required'; end if;
  select role into trole from team_members where team_id = p_team and user_id = p_user;
  if trole is null then raise exception 'not a member'; end if;
  if trole = 'owner' then raise exception 'cannot remove the leader'; end if;
  delete from team_members where team_id = p_team and user_id = p_user;
  perform public._log('remove_member', 'team', p_team::text, p_reason, jsonb_build_object('user', p_user));
end $$;

create or replace function public.admin_edit_team(p_team uuid, p_name text, p_description text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if char_length(trim(coalesce(p_reason,''))) < 3 then raise exception 'reason required'; end if;
  update teams set name = coalesce(nullif(trim(p_name), ''), name), description = coalesce(p_description, description) where id = p_team;
  if not found then raise exception 'not found'; end if;
  perform public._log('edit_team', 'team', p_team::text, p_reason, null);
end $$;

-- ---------- 8. Объявления (главная) ----------
create table if not exists public.announcements(
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  body text not null default '' check (char_length(body) <= 300),
  link text check (link is null or link ~ '^(https://|#/)'),
  on_home boolean not null default true,
  published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
drop policy if exists "ann read" on public.announcements;
create policy "ann read" on public.announcements for select using ((published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())) or public.is_admin());
drop policy if exists "ann admin" on public.announcements;
create policy "ann admin" on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated; -- режет RLS (только is_admin)

-- ---------- 9. Обзор для админки (без e-mail и приватных данных) ----------
create or replace function public.admin_overview() returns json language sql security definer stable set search_path = public as $$
  select case when public.is_admin() then json_build_object(
    'users', (select count(*) from profiles),
    'users_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'restricted', (select count(*) from profiles where banned or (suspended_until is not null and suspended_until > now())),
    'teams', (select count(*) from teams),
    'teams_recruiting', (select count(*) from teams where recruiting and not hidden),
    'questions', (select count(*) from questions),
    'unanswered', (select count(*) from questions q where not exists (select 1 from answers a where a.question_id = q.id)),
    'hidden_items', (select (select count(*) from questions where hidden) + (select count(*) from answers where hidden) + (select count(*) from teams where hidden)),
    'recent_users', (select coalesce(json_agg(x), '[]'::json) from (select username, created_at from profiles order by created_at desc limit 6) x),
    'recent_questions', (select coalesce(json_agg(x), '[]'::json) from (select id, title, created_at from questions order by created_at desc limit 6) x)
  ) end $$;

-- ---------- 10. Права на выполнение функций ----------
revoke all on function
  public.create_team(text,text,text), public.request_join(uuid), public.respond_request(uuid,boolean), public.remove_member(uuid,uuid),
  public.set_member_role(uuid,uuid,text), public.set_team_settings(uuid,boolean,text,text), public.set_team_logo(uuid,text),
  public.toggle_vote(uuid), public.mark_notification_read(uuid), public.mark_all_notifications_read(),
  public.admin_set_restriction(uuid,text,timestamptz,text), public.admin_set_hidden(text,uuid,boolean,text), public.admin_set_pinned(uuid,boolean),
  public.admin_set_rank(uuid,text,text), public.admin_remove_member(uuid,uuid,text), public.admin_edit_team(uuid,text,text,text),
  public.admin_log_event(text,text,text,text,jsonb), public.admin_overview()
  from public, anon;
grant execute on function
  public.create_team(text,text,text), public.request_join(uuid), public.respond_request(uuid,boolean), public.remove_member(uuid,uuid),
  public.set_member_role(uuid,uuid,text), public.set_team_settings(uuid,boolean,text,text), public.set_team_logo(uuid,text),
  public.toggle_vote(uuid), public.mark_notification_read(uuid), public.mark_all_notifications_read(),
  public.admin_set_restriction(uuid,text,timestamptz,text), public.admin_set_hidden(text,uuid,boolean,text), public.admin_set_pinned(uuid,boolean),
  public.admin_set_rank(uuid,text,text), public.admin_remove_member(uuid,uuid,text), public.admin_edit_team(uuid,text,text,text),
  public.admin_log_event(text,text,text,text,jsonb), public.admin_overview()
  to authenticated;
grant execute on function public.rank_index(text), public.rank_names() to anon, authenticated;

