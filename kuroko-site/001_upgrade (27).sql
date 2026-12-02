-- =====================================================================
-- KnB SR EU: миграция 001. Безопасна для повторного запуска, ничего не удаляет.
-- Supabase -> SQL Editor -> вставить целиком -> Run.
-- Предполагается, что schema.sql (admins, is_admin(), site_content, ads, bucket 'site') уже выполнен.
-- =====================================================================

-- 0. ИСПРАВЛЕНИЕ "permission denied for table site_content":
--    RLS-политики сами по себе не дают доступа: роли anon/authenticated должны иметь GRANT на таблицу.
--    В новых проектах Supabase эти права больше не выдаются автоматически.
grant usage on schema public to anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated; -- запись режет RLS (is_admin)
grant select on public.ads to anon, authenticated;
grant insert on public.ads to anon, authenticated;
grant update, delete on public.ads to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- 1. Админы: оставляем существующую таблицу admins (uid). Читать её можно только через is_admin().

-- 2. Персонажи (нормализованно) + атрибуты 0..240, NULL = не заполнено
create table if not exists public.characters(
  id text primary key,
  name text not null,
  team text not null,
  pos text check (pos is null or pos in ('PG','SG','SF','PF','C')),
  img text,
  desc_ru text, desc_en text,
  sort int default 0,
  updated_at timestamptz default now(),
  cb_close smallint check (cb_close between 0 and 240),
  cb_mid smallint check (cb_mid between 0 and 240),
  cb_three smallint check (cb_three between 0 and 240),
  cb_dunk smallint check (cb_dunk between 0 and 240),
  cb_layup smallint check (cb_layup between 0 and 240),
  cb_reb smallint check (cb_reb between 0 and 240),
  cb_blk smallint check (cb_blk between 0 and 240),
  cb_contest smallint check (cb_contest between 0 and 240),
  cb_stl smallint check (cb_stl between 0 and 240),
  cb_pass smallint check (cb_pass between 0 and 240),
  cb_strength smallint check (cb_strength between 0 and 240),
  cb_contest_res smallint check (cb_contest_res between 0 and 240),
  cb_vertical smallint check (cb_vertical between 0 and 240),
  cb_run smallint check (cb_run between 0 and 240),
  cb_dribble smallint check (cb_dribble between 0 and 240)
);

-- 3. Новости
create table if not exists public.news(
  id uuid primary key default gen_random_uuid(),
  title_ru text, title_en text,
  body_ru text, body_en text,
  category text not null default 'Update' check (category in ('Update','Maintenance','Event','Announcement')),
  cover_url text, source_url text,
  published boolean not null default false,
  published_at timestamptz default now(),
  created_at timestamptz default now()
);

-- 4. Коды
create table if not exists public.codes(
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  reward_ru text, reward_en text,
  status text not null default 'Active' check (status in ('Active','Expired')),
  expires_at timestamptz,
  created_at timestamptz default now()
);

-- 5. Профили
create table if not exists public.profiles(
  id uuid primary key references auth.users on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  avatar_url text, banner_url text,
  banned boolean not null default false,
  created_at timestamptz default now()
);
create unique index if not exists profiles_username_lower on public.profiles(lower(username));

create table if not exists public.favorite_characters(
  user_id uuid references public.profiles(id) on delete cascade,
  character_id text references public.characters(id) on delete cascade,
  position smallint not null default 0,
  primary key(user_id, character_id)
);

-- Лимит 5 избранных
create or replace function public.limit_favorites() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.favorite_characters where user_id=new.user_id) >= 5 then
    raise exception 'max 5 favorites';
  end if;
  return new;
end $$;
drop trigger if exists trg_limit_fav on public.favorite_characters;
create trigger trg_limit_fav before insert on public.favorite_characters for each row execute function public.limit_favorites();

-- Автосоздание профиля при регистрации (username берётся из user_metadata.username)
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare u text := coalesce(new.raw_user_meta_data->>'username','');
begin
  if u !~ '^[A-Za-z0-9_]{3,20}$' or exists(select 1 from public.profiles where lower(username)=lower(u)) then
    u := 'user_' || substr(replace(new.id::text,'-',''),1,8);
  end if;
  insert into public.profiles(id,username) values(new.id,u) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Запрет пользователю менять banned/id/created_at у себя
create or replace function public.protect_profile() returns trigger language plpgsql as $$
begin
  if not public.is_admin() then new.banned := old.banned; end if;
  new.id := old.id; new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists trg_protect_profile on public.profiles;
create trigger trg_protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- 6. RLS
alter table public.characters enable row level security;
alter table public.news enable row level security;
alter table public.codes enable row level security;
alter table public.profiles enable row level security;
alter table public.favorite_characters enable row level security;

drop policy if exists "chars read" on public.characters;  create policy "chars read" on public.characters for select using(true);
drop policy if exists "chars admin" on public.characters; create policy "chars admin" on public.characters for all using(public.is_admin()) with check(public.is_admin());

drop policy if exists "news read" on public.news;  create policy "news read" on public.news for select using(published or public.is_admin());
drop policy if exists "news admin" on public.news; create policy "news admin" on public.news for all using(public.is_admin()) with check(public.is_admin());

drop policy if exists "codes read" on public.codes;  create policy "codes read" on public.codes for select using(true);
drop policy if exists "codes admin" on public.codes; create policy "codes admin" on public.codes for all using(public.is_admin()) with check(public.is_admin());

drop policy if exists "profiles read" on public.profiles;  create policy "profiles read" on public.profiles for select using(true);
drop policy if exists "profiles insert own" on public.profiles; create policy "profiles insert own" on public.profiles for insert to authenticated with check(id=auth.uid());
drop policy if exists "profiles update own" on public.profiles; create policy "profiles update own" on public.profiles for update to authenticated using((id=auth.uid() and not banned) or public.is_admin()) with check((id=auth.uid() and not banned) or public.is_admin());

drop policy if exists "fav read" on public.favorite_characters;  create policy "fav read" on public.favorite_characters for select using(true);
drop policy if exists "fav write own" on public.favorite_characters; create policy "fav write own" on public.favorite_characters for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

-- 7. GRANT (RLS всё равно ограничивает)
grant select on public.characters, public.news, public.codes, public.profiles, public.favorite_characters to anon, authenticated;
grant insert, update, delete on public.characters, public.news, public.codes to authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.favorite_characters to authenticated;

-- 8. Перенос персонажей из существующего site_content (если есть). Данные не теряются, Touou -> Too.
insert into public.characters(id,name,team,pos,img,desc_ru,desc_en,sort)
select c->>'id', c->>'name', case when c->>'team'='Touou' then 'Too' else c->>'team' end,
       nullif(c->>'pos',''), nullif(c->>'img',''), nullif(c->'desc'->>'ru',''), nullif(c->'desc'->>'en',''), (ord-1)::int
from public.site_content sc, jsonb_array_elements(sc.data->'characters') with ordinality as t(c,ord)
where sc.id=1
on conflict (id) do nothing;
-- Если site_content пуст, персонажи загрузятся кнопкой "Импорт из content.json" в админке (однократно).
update public.characters set team='Too' where team='Touou';

-- 9. Storage: avatars/banners (публичное чтение, пишет только владелец в свою папку <uid>/...), site (админ)
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('avatars','avatars',true,2097152,array['image/png','image/jpeg','image/webp']),
 ('banners','banners',true,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;
update storage.buckets set file_size_limit=8388608, allowed_mime_types=array['image/png','image/jpeg','image/webp'] where id='site';

drop policy if exists "ub read" on storage.objects;  create policy "ub read" on storage.objects for select using(bucket_id in ('avatars','banners'));
drop policy if exists "ub write own" on storage.objects;
create policy "ub write own" on storage.objects for insert to authenticated with check(bucket_id in ('avatars','banners') and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "ub update own" on storage.objects;
create policy "ub update own" on storage.objects for update to authenticated using(bucket_id in ('avatars','banners') and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "ub delete own" on storage.objects;
create policy "ub delete own" on storage.objects for delete to authenticated using(bucket_id in ('avatars','banners') and (storage.foldername(name))[1]=auth.uid()::text);

-- 10. Админ-статистика без утечки приватных данных (email не отдаётся)
create or replace function public.admin_stats() returns json language sql security definer stable set search_path=public as $$
  select case when public.is_admin() then json_build_object(
    'users',(select count(*) from profiles),
    'characters',(select count(*) from characters),
    'news',(select count(*) from news where published),
    'codes',(select count(*) from codes where status='Active')) end $$;
grant execute on function public.admin_stats() to authenticated;
