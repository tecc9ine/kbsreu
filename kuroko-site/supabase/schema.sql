-- Выполните целиком в Supabase → SQL Editor → Run
create table admins(uid uuid primary key references auth.users on delete cascade);
alter table admins enable row level security; -- без политик: через API недоступна
create function is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from admins where uid=auth.uid()) $$;

create table site_content(id int primary key check(id=1), data jsonb not null, updated_at timestamptz default now());
alter table site_content enable row level security;
create policy "public read" on site_content for select using(true);
create policy "admin write" on site_content for all using(is_admin()) with check(is_admin());

create table ads(
 id uuid primary key default gen_random_uuid(),
 nick text not null check(char_length(nick) between 2 and 32),
 rank text not null check(char_length(rank)<=40),
 position text not null check(char_length(position)<=20),
 server text not null check(char_length(server)<=30),
 slots int not null check(slots between 1 and 6),
 description text not null check(char_length(description) between 5 and 500),
 contact text not null check(char_length(contact) between 3 and 100),
 status text not null default 'pending' check(status in('pending','approved','rejected')),
 created_at timestamptz default now());
alter table ads enable row level security;
create policy "read approved" on ads for select using(status='approved' or is_admin());
create policy "submit pending" on ads for insert to anon,authenticated with check(status='pending');
create policy "admin update" on ads for update using(is_admin()) with check(is_admin());
create policy "admin delete" on ads for delete using(is_admin());

insert into storage.buckets(id,name,public) values('site','site',true) on conflict do nothing;
create policy "site read" on storage.objects for select using(bucket_id='site');
create policy "site admin write" on storage.objects for all using(bucket_id='site' and is_admin()) with check(bucket_id='site' and is_admin());

-- ПОСЛЕ создания админа (Authentication → Users → Add user, email+пароль):
-- insert into admins select id from auth.users where email='ВАШ_EMAIL';
