# Publishing

English is the primary text. [Русская версия](ru/deploy.md). If the texts disagree, this one is correct.

Every document is kept in English and in Russian. English is the source. The Russian file is the translation under `docs/ru/`. A change updates both, in the same commit.

Three exits. Secrets enter none of them.

Local access values live in `.env` and `.env.local`. Both files stay on the machine. The repository contains only [`.env.example`](../.env.example), with empty fields.

Before any publish:

```bash
git status --short --untracked-files=all
git diff --cached --name-only
```

The list must not contain `.env`, `.env.local`, `.vercel/`, or a file that holds a password, a private key, or a token. If such a file is present, publishing stops.

## GitHub

The public repository contains the rules of the game, the stack, and these instructions, in both languages.

A commit lists the paths it needs. The whole working tree is not added:

```bash
git add README.md AGENTS.md .gitignore .vercelignore .env.example package.json
git add docs/concept.md docs/development.md docs/deploy.md
git add docs/ru/README.md docs/ru/concept.md docs/ru/development.md docs/ru/deploy.md
git add scripts/check-network.mjs scripts/wsl-install-aztec.sh
```

Then an ordinary commit and `git push`. Another repository and another branch are not used.

## Vercel

The site is a static client. The project in team `pittpvs-projects` is named `plonko`, the preset is Vite, and the output directory is `dist`. The account's other projects are not changed.

`vercel deploy` does not run until `web/` exists. When the client exists, the Vercel project root is set to `web`, and the deploy starts only from there:

```bash
vercel project inspect plonko --scope pittpvs-projects
vercel deploy --prod --scope pittpvs-projects
```

`.vercelignore` keeps documents and local tool directories out of the build. The token in `.env.local` is not copied into the repository or into a document.

## Server

The keeper occupies only `/opt/plonko`. Access is read from `.env`: `SERVER_IP`, `SERVER_PORT`, `SERVER_USER`, `SERVER_PASSWORD`. Those values are not substituted into documentation commands and are not printed in chat.

```bash
ssh -p "$SERVER_PORT" "$SERVER_USER@$SERVER_IP"
```

On the server, writes are allowed inside `/opt/plonko`. nginx, Docker, other services, `/var/www`, `/srv`, and `/opt/apps` are left unchanged. The keeper does not listen on ports 80 and 443 and is not added to the existing reverse proxy.

## Check

- [ ] `git status` shows no secrets
- [ ] the added files contain no password, server IP, private key, or token
- [ ] the English document and its file in `docs/ru/` were both updated
- [ ] Vercel builds `web/`, not the repository root
- [ ] on the server, only `/opt/plonko` changed
