<p align="center">
  <img src="docs/brand/trackWalletLogo.png" alt="TrackWallet" width="320">
</p>

<p align="center">
  A personal finance tracker with a <b>React web app</b>, a <b>Flutter mobile app</b> and one <b>Express + Postgres API</b>,
  deployed to my home server by GitHub Actions.
</p>

<p align="center">
  <img alt="CI / Deploy" src="https://github.com/damian2802/track-wallet/actions/workflows/deploy.yml/badge.svg?branch=main">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB">
  <img alt="Flutter" src="https://img.shields.io/badge/Flutter-02569B?logo=flutter&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL_16-4169E1?logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white">
</p>

I built TrackWallet to replace the spreadsheet I used for my own money, and I use it every day. It covers income and expenses, recurring bills, savings, and the running costs of a car.

## Screenshots

<sub>Demo account with made-up data.</sub>

![Dashboard](docs/screenshots/dashboard.png)

| Transactions | Vehicles | Saving accounts |
|---|---|---|
| ![Transactions](docs/screenshots/transactions.png) | ![Vehicles](docs/screenshots/vehicles.png) | ![Saving accounts](docs/screenshots/accounts.png) |

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Mobile home" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-transactions.png" alt="Mobile transactions" width="260">
</p>

## Features

- **Transactions:** income and expenses with categories, filters, and infinite scroll backed by cursor pagination.
- **Dashboard:** income, expenses, savings and net worth, plus a breakdown by category for any month.
- **Recurring transactions:** monthly or yearly bills and salaries. An hourly job creates each one when it comes due, and you can preview what's coming up.
- **Saving accounts:** balances tracked over time with dated valuations.
- **Vehicles:** fuel logs with consumption stats, plus maintenance history and costs per vehicle.
- **Accounts:** email/password or Google sign-in. Every query is scoped to the logged-in user.
- **Two clients, one API:** the web and mobile apps offer the same features against the same backend.

## Tech stack

| Part | Stack | Folder |
|---|---|---|
| Backend | Node 24, Express 5, TypeScript, better-auth, zod, node-pg-migrate, Postgres 16 | [`backend/`](backend) |
| Web | React 19, Vite, Bootstrap 5 | [`frontend-web/`](frontend-web) |
| Mobile | Flutter, provider, dio | [`frontend_mobile/`](frontend_mobile) |
| Shared types | TypeScript request/response types used by the backend and the web app | [`shared-types/`](shared-types) |
| Infra | Docker Compose, nginx, GitHub Actions, self-hosted runner, Tailscale | [`docker-compose.yml`](docker-compose.yml), [`.github/workflows/`](.github/workflows) |

## Architecture

```mermaid
flowchart LR
    web["React web app"] -->|"/api (same origin)"| nginx
    mobile["Flutter app"] -->|"bearer token"| nginx
    nginx --> api["Express API"]
    api --> db[("Postgres")]
    job["Hourly recurring job"] --> api
```

The same layering runs through each part, so every feature lives in a predictable place:

- **Backend:** `Routes → Controller → Service → Repository`, one folder per module in `backend/src/api/<module>`. Requests are validated with zod at the edge, and repositories use plain parameterised SQL.
- **Web:** `Api → Hook → Layout → Component` per feature in `frontend-web/src/features/<feature>`.
- **Mobile:** `Api → Provider → Screen → Widget` per feature in `frontend_mobile/lib/features/<feature>`, the mobile mirror of the web structure.

## Engineering highlights

- **Integration tests against a real database.** The backend tests use Vitest + Supertest against the real Express app and a throwaway Postgres container, not mocks. Each endpoint is tested for 401s, its exact response shape, every validation error, pagination, and **user isolation** (one user can never see or change another user's data). The clock is pinned so date-based logic such as the recurring scheduler is deterministic.
- **CI/CD to my home server.** Every push to `main` runs lint, type checks, the build and the tests on a GitHub-hosted runner. Only if all of that passes, a self-hosted runner on the server rebuilds the containers and polls a health check. Pull requests never run on the self-hosted runner.
- **Secrets stay out of the repo.** Production secrets live only on the server, and every env file has a committed `.example` template.
- **Quality gates on every commit.** A husky pre-commit hook runs ESLint (including a custom naming rule), `tsc --noEmit` and `npm audit` for the backend and web app.
- **Shared types.** The backend and the web app import the same request/response types from `shared-types`, so an API change that breaks the frontend fails the type check.

---

## Running it locally

Requirements: Docker Desktop (or Docker Engine + Compose v2), Node 24, and Flutter for the mobile app.

```bash
# 1. Env files (gitignored; the .example files list every variable)
cp .env.dev.backend.example  .env.dev.backend
cp .env.dev.frontend.example .env.dev.frontend
#    then fill in the values

# 2. Root install: sets up the husky pre-commit hook
npm install

# 3. Start the dev stack (nginx, web, API, Postgres) with hot reload
docker compose --profile dev up -d
```

Open **http://localhost**. The API answers at `http://localhost/api/health` → `{"status":"ok"}`.

### Tests

```bash
docker compose --profile test up -d db-test   # throwaway Postgres on port 5434
cd backend
npm test                                      # or: npm run test:watch
```

Tests live in `backend/test/<module>/<action>.test.ts`. They refuse to run against any database whose name doesn't end in `_test`.

### Lint

```bash
npm run lint                         # backend + web (also runs on every commit)
cd frontend_mobile && flutter analyze
```

### Mobile app

The mobile app isn't in Docker. The backend URL is set at build time from a gitignored config file:

```bash
cd frontend_mobile
cp config/app_config.example.json config/app_config.json   # then edit API_BASE_URL
flutter pub get
flutter run --dart-define-from-file=config/app_config.json         # device or emulator
flutter build apk --dart-define-from-file=config/app_config.json   # → build/app/outputs/flutter-apk/app-release.apk
```

Without the config file the app falls back to `http://10.0.2.2` (the host machine from the Android emulator).

---

## Operations

Docker profiles, backup and restore, managing production on the server, and troubleshooting are covered in [docs/OPERATIONS.md](docs/OPERATIONS.md).
