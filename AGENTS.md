# Agent instructions

The game is `docs/concept.md`. The stack and network are `docs/development.md`. Publishing is `docs/deploy.md`.

## Languages

Documentation is maintained in English and Russian. English is primary. Russian lives in `docs/ru/` and is a translation of the English text.

When a document changes, update both languages in the same change. If the two texts disagree, follow the English one.

Документация ведётся на английском и русском. Основной язык — английский. Русский текст в `docs/ru/` — перевод. При расхождении верен английский.

## Secrets

Passwords, tokens, private keys, and the server address stay in `.env` and `.env.local`. Do not copy them into tracked files, commits, or text that will enter the repository.

Before `git add`, read the full file list. Add paths one by one. Do not add the whole working tree in one command.

```bash
git add README.md AGENTS.md docs/concept.md docs/development.md docs/deploy.md
git add docs/ru/README.md docs/ru/concept.md docs/ru/development.md docs/ru/deploy.md
```

If `.env`, `.env.local`, or `.vercel` is staged, unstage those paths and do not create the commit.

## GitHub

The public repository is the game's documentation and code. After the commit, `git push`. Do not overwrite someone else's repository.

## Vercel

The project is `plonko` in the team `pittpvs-projects`. Do not run `vercel deploy` until `web/` exists. When the client exists, the Vercel root is `web`, and the deploy starts from there. Do not change the account's other projects.

## Server

Read access from `.env` and do not print it. Write only inside `/opt/plonko`. Do not touch nginx, Docker, other services, `/var/www`, `/srv`, or `/opt/apps`. Do not listen on ports 80 or 443.
