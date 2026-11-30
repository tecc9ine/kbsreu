# KnB: Street Rivals EU — by z4vet
1. **Supabase** (supabase.com, Free): создайте проект → SQL Editor → вставьте `supabase/schema.sql` → Run. Authentication → Users → Add user (ваш email+пароль) → выполните последнюю закомментированную строку SQL со своим email.
2. Project Settings → API: скопируйте Project URL и **anon/publishable** ключ в `config.js`. Никогда не используйте service_role.
3. **Netlify** (netlify.com, Free): Add new site → Deploy manually → перетащите папку проекта. Получите https://имя.netlify.app. Админка: `/admin/`.
4. Картинки: `assets/images/characters/<id>.webp` (id = имя в нижнем регистре через дефис, например `tetsuya-kuroko.webp`). Нет файла — показывается заглушка.
5. Контент: в админке «Контент (JSON)» — скачать бэкап, править, загрузить. Невалидный файл не применяется.
Лимиты Free: у Supabase пауза проекта после ~1 недели неактивности и лимиты БД/трафика; у Netlify — лимиты трафика/билдов. При превышении сайт может быть временно недоступен; платных услуг не требуется.
