# KnB: Street Rivals EU: обновлённый сайт

Статический сайт (без сборки), Cloudflare Workers Static Assets + Supabase. Роутинг: `#/...`, URL не меняется.

## Что нужно сделать вам
1. Supabase → SQL Editor → выполнить `supabase/migrations/001_upgrade.sql` целиком (безопасно для повторного запуска, ничего не удаляет).
2. Затем выполнить `supabase/migrations/003_upgrade.sql` — добавляет таблицы команд, заявок на вступление, вопросов, расширенные поля профиля (ранг, команда, дискорд, био).
3. Если ещё не сделали: Authentication → Users → ваш пользователь, затем SQL: `insert into admins select id from auth.users where email='ВАШ_EMAIL' on conflict do nothing;`
4. Authentication → URL Configuration: Site URL = `https://kbsreu.harrikane0.workers.dev/`, добавьте его же в Redirect URLs (нужно для подтверждения email и восстановления пароля). Authentication → Providers → Email: включите Confirm email.
5. Зайдите в `/admin/` → Персонажи → «Импорт персонажей из content.json» (один раз, если таблица пуста).
6. Деплой как раньше (wrangler deploy / git push). Ключ в `config.js` публичный (publishable), service_role нигде не используется.

## Администратор
Права проверяются на сервере: `is_admin()` + RLS. Роль хранится в таблице `admins`, пользователь не может изменить её через профиль или metadata.

## Исправление «любимые персонажи не сохраняются»
Выполните в Supabase SQL Editor `supabase/migrations/002_favorites_fix.sql` (убирает внешний ключ на пустую таблицу characters). После этого сохранение избранных работает и со статичным content.json, и после импорта в БД.

## Локальный предпросмотр (без деплоя в гит)

Сайт статический — можно открыть локально, не заливая в гит:

- **VS Code Live Server**: установите расширение "Live Server", нажмите правой кнопкой на `index.html` → "Open with Live Server".
- **Python**: `python -m http.server 8000` в папке сайта, затем откройте `http://localhost:8000`.
- **npx serve**: `npx serve .` в папке сайта.

После этого все изменения в HTML/CSS/JS видны мгновенно при обновлении страницы.

## Редизайн (Night Court)
- Новый визуальный стиль: `css/style.css` (токены в `:root`, светлая тема в `[data-theme=light]`).
- Статы: 100 — стандартная граница шкалы, значения выше 100 не обрезаются. Полосы показывают сегмент до 100 и отдельный сегмент перелива, радар расширяет ось под реальные данные и выделяет кольцо 100. Логика — `REF`, `domainOf`, `track`, `radar` в `js/app.js`.
- В БД значения хранятся как раньше (0–240, ограничение CHECK в `001_upgrade.sql`); схема не менялась, админ-форма принимает те же 0–240.
