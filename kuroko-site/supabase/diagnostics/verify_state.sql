-- =====================================================================
-- ТОЛЬКО ЧТЕНИЕ. Ничего не создаёт, не меняет и не удаляет (только SELECT).
-- Supabase -> SQL Editor -> New query -> вставить -> Run.
-- Результат: один JSON с названиями таблиц/политик/прав. Там нет ключей, паролей, e-mail.
-- Скопируйте результат (колонка state_report) и пришлите в чат.
-- =====================================================================
select jsonb_pretty(jsonb_build_object(
  'public_tables', (
    select coalesce(jsonb_agg(jsonb_build_object('table', c.relname, 'rls_enabled', c.relrowsecurity, 'approx_rows', s.n_live_tup) order by c.relname), '[]'::jsonb)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_stat_user_tables s on s.relid = c.oid
    where n.nspname = 'public' and c.relkind = 'r'),
  'profiles_columns', (
    select coalesce(jsonb_agg(jsonb_build_object('column', column_name, 'type', data_type) order by ordinal_position), '[]'::jsonb)
    from information_schema.columns where table_schema = 'public' and table_name = 'profiles'),
  'policies', (
    select coalesce(jsonb_agg(jsonb_build_object('table', schemaname || '.' || tablename, 'policy', policyname, 'command', cmd, 'roles', roles, 'using', qual, 'with_check', with_check) order by schemaname, tablename, policyname), '[]'::jsonb)
    from pg_policies where schemaname in ('public', 'storage')),
  'table_grants', (
    select coalesce(jsonb_agg(jsonb_build_object('table', table_name, 'role', grantee, 'privileges', privs) order by table_name, grantee), '[]'::jsonb)
    from (select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) as privs
          from information_schema.role_table_grants
          where table_schema = 'public' and grantee in ('anon', 'authenticated')
          group by table_name, grantee) g),
  'functions', (
    select coalesce(jsonb_agg(jsonb_build_object('function', p.proname, 'security_definer', p.prosecdef) order by p.proname), '[]'::jsonb)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'),
  'triggers', (
    select coalesce(jsonb_agg(jsonb_build_object('table', event_object_schema || '.' || event_object_table, 'trigger', trigger_name, 'timing', action_timing, 'event', event_manipulation) order by event_object_schema, event_object_table, trigger_name), '[]'::jsonb)
    from information_schema.triggers where event_object_schema in ('public', 'auth')),
  'buckets', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'public', public, 'file_size_limit', file_size_limit, 'allowed_mime_types', allowed_mime_types) order by id), '[]'::jsonb)
    from storage.buckets)
)) as state_report;

-- ---------------------------------------------------------------------
-- ВТОРОЙ запрос (запускайте отдельно, ТОЖЕ только чтение). Только числа.
-- Если он выдаст «relation ... does not exist» — это тоже полезный ответ, сообщите его.
-- ---------------------------------------------------------------------
-- select
--   (select count(*) from auth.users)    as auth_users,
--   (select count(*) from public.profiles) as profiles,
--   (select count(*) from public.admins)   as admins,
--   (select count(*) from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)) as users_without_profile;
