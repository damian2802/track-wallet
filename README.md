# TrackWallet

Personal income and expense tracker: a React web app, a Flutter mobile app, and an Express + Postgres backend.

| Part | Stack | Folder |
|---|---|---|
| Backend | Express 5, TypeScript, better-auth, Postgres 16 | `backend/` |
| Web | React 19, Vite, Bootstrap 5 | `frontend-web/` |
| Mobile | Flutter, provider, dio | `frontend_mobile/` |
| Shared types | TypeScript types used by backend and web | `shared-types/` |

Everything except the mobile app runs in Docker, from one `docker-compose.yml` split into three **profiles**:

| Profile | Services | Used for |
|---|---|---|
| `dev` | `nginx-dev`, `frontend-dev`, `backend-dev`, `db-dev` | Local development with hot reload |
| `test` | `db-test` | Throwaway database for the backend integration tests |
| `prod` | `frontend-prod`, `backend-prod`, `db-prod` | The home server |

> Plain `docker compose up` with no profile starts nothing. Always pass `--profile dev`, `--profile test` or `--profile prod`.

---

## First-time setup

Requirements: Docker Desktop (or Docker Engine + Compose v2), Node 24, and Flutter for the mobile app.

```bash
# 1. Env files (gitignored; the .example files list every variable)
cp .env.dev.backend.example  .env.dev.backend
cp .env.dev.frontend.example .env.dev.frontend
#    then fill in the values

# 2. Root install: sets up the husky pre-commit hook (runs lint on commit)
npm install
```

---

## Development

### Start, stop, rebuild

```bash
docker compose --profile dev up -d            # start everything in the background
docker compose --profile dev up -d --build    # rebuild images first (after Dockerfile or package.json changes)
docker compose --profile dev ps               # what's running
docker compose --profile dev stop             # stop, keep containers
docker compose --profile dev down             # stop and remove containers (database data is KEPT)
docker compose --profile dev restart backend-dev   # restart one service
```

Open the app at **http://localhost**. The backend and web app reload on file changes, since the source folders are mounted into the containers.

| Service | URL / port | Notes |
|---|---|---|
| `nginx-dev` | http://localhost (80) | Serves the web app and proxies `/api/*` to the backend |
| `frontend-dev` | internal 3000 | Vite dev server |
| `backend-dev` | internal 5000 | `GET /api/health` → `{"status":"ok"}` |
| `db-dev` | `localhost:5433` | Postgres, for a GUI client like DBeaver or pgAdmin |

### Logs and shells

```bash
docker compose --profile dev logs -f backend-dev      # follow backend logs (Ctrl+C to stop)
docker compose --profile dev logs --tail=100 db-dev   # last 100 lines

docker exec -it backend-dev sh                        # shell inside the backend container
docker exec -it db-dev sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'   # SQL prompt
```

---

## Database

### Migrations

Migrations are plain SQL files in `backend/migrations/public/` (node-pg-migrate). They **run automatically** every time the backend container starts (`backend/docker-entrypoint.sh` runs bootstrap, then migrate, then the server).

```bash
cd backend
npm run migrate:create -- add_budgets_table public   # creates migrations/public/<timestamp>_add_budgets_table.sql
```

Then fill in the `-- up migration` and `-- down migration` sections and restart the backend to apply it:

```bash
docker compose --profile dev restart backend-dev
```

Rules (see `.claude/skills/backend-structure`): no indexes, no `CHECK` constraints, no seed data, and never edit a migration that has already run. Add a new one instead.

### Backup

Backups are written to `backups/` (gitignored: dumps contain real user data). The dump is created **inside** the container and then copied out, so the same commands work in Git Bash, PowerShell, macOS and Linux.

**Dev:**

```bash
mkdir -p backups
docker exec db-dev sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/backup.dump'
docker cp db-dev:/tmp/backup.dump backups/dev-2026-11-09.dump
docker exec db-dev sh -c 'rm /tmp/backup.dump'
```

**Prod** (on the server, see [Production](#production)):

```bash
mkdir -p ~/backups
docker exec db-prod sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/backup.dump'
docker cp db-prod:/tmp/backup.dump ~/backups/prod-$(date +%F).dump
docker exec db-prod sh -c 'rm /tmp/backup.dump'
```

`-Fc` is Postgres's compressed custom format; restore it with `pg_restore`, not `psql`. Copy prod backups **off the server** too, since a backup on the same disk doesn't protect against losing that disk.

### Restore

Restoring **replaces** the current data in that database. Stop the backend first so nothing writes during the restore.

**Dev:**

```bash
docker compose --profile dev stop backend-dev
docker cp backups/dev-2026-11-09.dump db-dev:/tmp/backup.dump
docker exec db-dev sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner /tmp/backup.dump'
docker exec db-dev sh -c 'rm /tmp/backup.dump'
docker compose --profile dev start backend-dev
```

**Prod:** the same steps with `db-prod`, `backend-prod` and `--profile prod`. **Take a fresh backup first**, so you can undo a restore of the wrong file.

### Reset the dev database

Deletes **all** dev data. Migrations recreate the empty tables when the backend starts.

```bash
docker compose --profile dev down
docker volume rm track-wallet_db_dev_data
docker compose --profile dev up -d
```

> Avoid `docker compose down -v` unless you mean it: `-v` deletes **every** volume of the profile, including the database and the cached `node_modules`.

---

## Tests

Backend integration tests (Vitest + Supertest) run the real app against a throwaway Postgres in the `db-test` container, on port 5434. It's separate from `db-dev`, and its data lives in memory.

```bash
docker compose --profile test up -d db-test   # once; leave it running
cd backend
npm test                                      # run all tests once
npm run test:watch                            # re-run on file changes
docker compose --profile test stop db-test    # stop it when you're done (dev containers keep running)
```

Tests live in `backend/test/<module>/`, e.g. `test/transactions/` and `test/dashboard/`. They only use `TEST_DATABASE_URL` (default `postgres://test:test@localhost:5434/track_wallet_test`), never `DATABASE_URL`, and refuse to run against a database whose name doesn't end in `_test`.

CI runs the same tests on every push and pull request to `main`. A failing test blocks the deploy.

---

## Lint

```bash
npm run lint                     # backend + web, from the repo root (also runs on every commit)
npm run lint --prefix backend
npm run lint --prefix frontend-web
cd frontend_mobile && flutter analyze
```

---

## Mobile app

The mobile app isn't in Docker. Point it at the backend in `frontend_mobile/lib/core/config/app_config.dart` (`apiBaseUrl`), then:

```bash
cd frontend_mobile
flutter pub get
flutter run                 # on a connected device or emulator
flutter build apk           # release APK → build/app/outputs/flutter-apk/app-release.apk
```

Bump `version:` in `frontend_mobile/pubspec.yaml` for each release. An already-installed build keeps calling the API paths it was built with, so reinstall after backend URL changes.

---

## Production

### Deploying

Production runs on the home server and **deploys automatically on every push to `main`** (`.github/workflows/deploy.yml`):

1. **`checks`** (GitHub-hosted runner): install, lint, build, and run the backend tests.
2. **`deploy`** (self-hosted runner on the server, only after `checks` passes): `docker compose up -d --build`, then poll `/api/health`.

Secrets live only on the server, in `/opt/track-wallet/secrets/.env.prod.backend`; the deploy copies that file in. Use `.env.prod.backend.example` as the template.

### Managing it by hand on the server

Run these from the runner's checkout directory, which contains `docker-compose.yml`, usually `~/actions-runner/_work/track-wallet/track-wallet`. First set the same project name and profile the deploy uses:

```bash
cd ~/actions-runner/_work/track-wallet/track-wallet
export COMPOSE_PROJECT_NAME=track-wallet COMPOSE_PROFILES=prod
```

```bash
docker compose ps                         # status
docker compose logs -f backend-prod       # follow backend logs
docker compose logs --tail=100 db-prod
docker compose restart backend-prod       # restart one service
docker compose stop                       # stop everything (data is kept)
docker compose up -d                      # start again
docker compose up -d --build              # rebuild and start (what the deploy does)
curl http://localhost/api/health          # → {"status":"ok"}
```

`db-prod` isn't published to the host. For a SQL prompt:

```bash
docker exec -it db-prod sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

> ⚠️ **Never run `docker compose down -v` in production.** It deletes the `track-wallet_db_prod_data` volume, which is all your data. Changing `POSTGRES_USER`, `POSTGRES_PASSWORD` or `POSTGRES_DB` after the first start also needs special care: Postgres only reads them when the volume is first created. Back up, then plan the change.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `[Better Auth]: Invalid origin: <host>` / login fails from a new address | Add that exact origin to `TRUSTED_ORIGINS` in the backend env file and restart the backend. The short MagicDNS name, the full name and the raw IP are all different origins. |
| `port is already allocated` on port 80 | Something else is using port 80: another web server, or the dev and prod profiles on the same machine (both use 80). Stop the other one. |
| Port 5433 or 5434 in use | Another Postgres is on that port. Stop it or change the left side of `ports:` in `docker-compose.yml`. |
| `npm test`: "Can't reach the test database" | Start it: `docker compose --profile test up -d db-test`. |
| Backend keeps restarting | `docker compose --profile dev logs backend-dev`. Usually a failed migration or a wrong `DATABASE_URL`. |
| A `docker exec ... /tmp/...` command fails in Git Bash with a `C:/Users/...` path | Git Bash rewrites `/paths` into Windows paths. Wrap the in-container part in `sh -c '...'` as the commands above do, or prefix the command with `MSYS_NO_PATHCONV=1`. |
