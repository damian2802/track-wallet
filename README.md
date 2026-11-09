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
docker compose --profile dev down -v          # down container and remove volume (Run this if all database are backed up)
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

### Backup

Backups are **data-only** SQL files: every table's rows plus each id sequence's current value, but no schema. The schema always comes from the migrations, so a dump restores cleanly into any database the migrations have set up.

- Dumps go in `backend/src/db/` and are gitignored (`backend/src/db/*.sql`): they contain real user data.
- The migration history is left out (`public.pgmigrations` and its id sequence), so the target keeps its own record of which migrations ran.
- The `bash` blocks are for **Git Bash, Linux or macOS**. On Windows **PowerShell**, use the `powershell` blocks instead: PowerShell has no `<`, its `>` writes UTF-16 (which `psql` can't read), and PowerShell 5.1 strips `"` inside arguments passed to `docker`. The PowerShell versions avoid all three by writing and reading the file inside the container and copying it with `docker cp`.

**Dev:**

```bash
docker exec db-dev sh -c 'pg_dump --data-only -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --exclude-table-data=public.pgmigrations \
  --exclude-table-data=public.pgmigrations_id_seq' \
  > backend/src/db/dump-data-dev-$(date +%d%m%Y).sql
```

```powershell
$f = "dump-data-dev-$(Get-Date -Format ddMMyyyy).sql"
docker exec db-dev sh -c 'pg_dump --data-only -U $POSTGRES_USER -d $POSTGRES_DB --exclude-table-data=public.pgmigrations --exclude-table-data=public.pgmigrations_id_seq -f /tmp/dump.sql'
docker cp db-dev:/tmp/dump.sql "backend/src/db/$f"
docker exec db-dev sh -c 'rm /tmp/dump.sql'
```

**Prod** (on the server, from the checkout directory, see [Production](#production)):

```bash
docker exec db-prod sh -c 'pg_dump --data-only -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --exclude-table-data=public.pgmigrations \
  --exclude-table-data=public.pgmigrations_id_seq' \
  > backend/src/db/dump-data-prod-$(date +%d%m%Y).sql

# Move it out of the checkout straight away: the next deploy's checkout cleans
# ignored files, which would delete it.
mkdir -p ~/backups && mv backend/src/db/dump-data-prod-*.sql ~/backups/
```

Copy prod backups **off the server** too, since a backup on the same disk doesn't protect against losing that disk.

> No `--sequence-data` flag: that option only exists in newer `pg_dump` versions than this project's Postgres 16. On 16, `--data-only` already includes the sequence values (`SELECT pg_catalog.setval(...)`).

### Restore

A data-only dump loads into **empty tables**: the migrations must have run, but no rows can exist yet (an existing row with the same id stops the restore). It runs as one transaction, so on any error **nothing** is changed.

`session_replication_role = replica` switches off foreign-key checks during the load, so table order doesn't matter (e.g. `transactions` before `categories`).

**Restore into dev** (e.g. a prod dump, to debug with real data):

```bash
# 1. Start from an empty dev database. The backend's migrations recreate the tables on start.
docker compose --profile dev down
docker volume rm track-wallet_db_dev_data
docker compose --profile dev up -d
docker compose --profile dev logs -f backend-dev    # wait for "Server running", then Ctrl+C

# 2. Load the data with the backend stopped, so nothing writes in between.
docker compose --profile dev stop backend-dev
docker exec -i db-dev sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 --single-transaction \
  -c "SET session_replication_role = replica;" -f -' \
  < backend/src/db/dump-data-dev-09112026.sql
docker compose --profile dev start backend-dev
```

Step 2 in PowerShell (step 1's commands are the same in both shells). `PGOPTIONS` does the same job as the `SET` above, without needing quotes:

```powershell
docker compose --profile dev stop backend-dev
docker cp backend/src/db/dump-data-dev-09112026.sql db-dev:/tmp/restore.sql
docker exec -e PGOPTIONS=-csession_replication_role=replica db-dev sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -v ON_ERROR_STOP=1 --single-transaction -q -f /tmp/restore.sql'
docker exec db-dev sh -c 'rm /tmp/restore.sql'
docker compose --profile dev start backend-dev
```

**Restore into prod:** the same two steps with `db-prod`, `backend-prod`, the `track-wallet_db_prod_data` volume and the prod compose settings. Step 1 **deletes all production data**. Take a fresh backup first, and check that you're restoring the right file.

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
