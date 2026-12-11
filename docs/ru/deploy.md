# Публикация

Перевод. Основной текст — [английский](../deploy.md). Если тексты расходятся, верен английский.

Три разных выхода. Секреты не попадают ни в один из них.

Локальные значения доступа живут в `.env` и `.env.local`. Оба файла остаются на машине. В репозиторий входит только [`.env.example`](../../.env.example) с пустыми полями.

Перед любой выгрузкой:

```bash
git status --short --untracked-files=all
git diff --cached --name-only
```

В списке не должно быть `.env`, `.env.local`, `.vercel/` и файлов с паролем, приватным ключом или токеном. Если такой файл есть, выгрузка останавливается.

## GitHub

Публичный репозиторий содержит правила игры, стек и эти инструкции.

В коммит входят только нужные пути, целиком рабочее дерево не добавляется:

```bash
git add README.md AGENTS.md .gitignore .vercelignore .env.example package.json
git add docs/concept.md docs/development.md docs/deploy.md
git add docs/ru/README.md docs/ru/concept.md docs/ru/development.md docs/ru/deploy.md
git add scripts/check-network.mjs scripts/wsl-install-aztec.sh
```

Дальше обычный коммит и `git push`. Чужой репозиторий и чужая ветка не используются.

## Vercel

Сайт — статический клиент. Проект в команде `pittpvs-projects` называется `plonko`, пресет Vite, каталог выдачи `dist`. Другие проекты аккаунта не меняются.

`vercel deploy` не запускается, пока нет каталога `web/`. Когда клиент появится, корень проекта на Vercel ставится в `web`, и только оттуда идёт выкладка:

```bash
vercel project inspect plonko --scope pittpvs-projects
vercel deploy --prod --scope pittpvs-projects
```

`.vercelignore` не отдаёт на сборку документы и локальные служебные каталоги. Токен в `.env.local` в репозиторий и в документ не копируется.

## Сервер

Keeper занимает только `/opt/plonko`. Доступ читается из `.env`: `SERVER_IP`, `SERVER_PORT`, `SERVER_USER`, `SERVER_PASSWORD`. Эти значения в команды документации не подставляются и в чат не выводятся.

```bash
ssh -p "$SERVER_PORT" "$SERVER_USER@$SERVER_IP"
```

На сервере разрешено писать внутрь `/opt/plonko`. Не меняются nginx, Docker, чужие службы, `/var/www`, `/srv` и `/opt/apps`. Keeper не слушает порты 80 и 443 и не добавляется в чужой reverse proxy.

## Проверка

- [ ] английский документ и его файл в `docs/ru/` обновлены вместе
- [ ] `git status` не показывает секреты
- [ ] в добавленных файлах нет пароля, IP сервера, приватного ключа и токена
- [ ] Vercel собирает `web/`, а не корень репозитория
- [ ] на сервере изменён только `/opt/plonko`
