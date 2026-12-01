-- Исправление: любимые персонажи не сохранялись.
-- Причина: favorite_characters.character_id имел внешний ключ на public.characters(id).
-- Пока таблица characters пуста (персонажи берутся из data/content.json),
-- любой INSERT падал с foreign key violation. Безопасно запускать повторно.
alter table public.favorite_characters drop constraint if exists favorite_characters_character_id_fkey;

-- Лимит 5 считается только по другим строкам и только при вставке
create or replace function public.limit_favorites() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.favorite_characters where user_id=new.user_id and character_id<>new.character_id) >= 5 then
    raise exception 'max 5 favorites';
  end if;
  return new;
end $$;

-- Права на случай, если они не были выданы
grant select on public.favorite_characters to anon, authenticated;
grant insert, update, delete on public.favorite_characters to authenticated;
grant insert, update on public.profiles to authenticated;
