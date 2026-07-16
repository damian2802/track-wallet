# Deployment — Ubuntu home server (via Tailscale)

Pushing to `main` automatically deploys the full stack (web + backend + Postgres)
to the home server using a **self-hosted GitHub Actions runner**. The runner lives
on the server and only makes outbound connections to GitHub, so nothing needs to be
exposed to the internet and no SSH/Tailscale keys are stored in GitHub.

The pieces:

- `.github/workflows/deploy.yml` — runs on the self-hosted runner on push to `main`.
- `docker-compose.yml` — one file for both environments, split by profile. The `prod`
  profile has `frontend-prod` (nginx: SPA + `/api` proxy, port 80), `backend-prod`
  (node, internal 5000), `db-prod` (Postgres, internal, named volume); the `dev`
  profile has the local-development equivalents. A profile is always required —
  bare `docker compose up` starts nothing.
- Real secrets live on the server at `/opt/track-wallet/secrets/.env.prod.backend`
  (never committed).

---

## One-time server setup

Run these **on the Ubuntu server**. You only do this once.

### 1. Install Docker Engine + Compose plugin

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"   # log out/in afterwards so docker works without sudo
docker compose version            # verify the compose plugin is present
```

### 2. Find your Tailscale MagicDNS name

```bash
# Full FQDN of this machine (ignore the trailing dot), e.g. homeserver.<tailnet>.ts.net
tailscale status --json | grep -m1 DNSName
```

Use that `http://<name>.ts.net` value for `BETTER_AUTH_URL` and `TRUSTED_ORIGINS` below.
(MagicDNS must be enabled in the Tailscale admin console for this hostname to resolve.)

### 3. Create the production secrets file

Write it directly on the server (no repo checkout needed). Replace `<name>.ts.net`
with your MagicDNS name from step 2:

```bash
sudo mkdir -p /opt/track-wallet/secrets

sudo tee /opt/track-wallet/secrets/.env.prod.backend > /dev/null <<'EOF'
NODE_ENV=production
PORT=5000
POSTGRES_USER=appuser
POSTGRES_PASSWORD=CHANGE_ME_strong_password
POSTGRES_DB=expense_tracker
DATABASE_URL=postgresql://appuser:CHANGE_ME_strong_password@db-prod:5432/expense_tracker
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
BETTER_AUTH_SECRET=CHANGE_ME_secret
BETTER_AUTH_URL=http://<name>.ts.net/api/auth
TRUSTED_ORIGINS=http://<name>.ts.net
EOF

sudo chmod 600 /opt/track-wallet/secrets/.env.prod.backend
```

Then fill in the real values (`sudo nano /opt/track-wallet/secrets/.env.prod.backend`):
- `POSTGRES_PASSWORD` **and the matching password inside `DATABASE_URL`** (same value, two places).
  Use a **URL-safe** password (letters/digits only, e.g. `openssl rand -hex 24`) —
  characters like `@ : / + = #` break the `DATABASE_URL` and cause
  `password authentication failed`.
- `BETTER_AUTH_SECRET` — generate with `openssl rand -base64 32`.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` only if using Google login (optional).

> If you change `POSTGRES_PASSWORD` after the DB volume already exists, Postgres
> keeps the **old** password (it only initializes once). Wipe and recreate:
> `docker volume rm track-wallet_db_prod_data` (after stopping the containers),
> then redeploy.

The file must be **readable by the user the runner runs as** (the account that ran
`svc.sh install`, e.g. `user`). Since it was created with `sudo`, hand ownership
to that user — mode `600` then means "owner-only", and the runner is the owner:

```bash
sudo chown user:user /opt/track-wallet/secrets/.env.prod.backend
sudo chmod 600 /opt/track-wallet/secrets/.env.prod.backend
```

### 4. Install the self-hosted GitHub Actions runner

In GitHub: **repo → Settings → Actions → Runners → New self-hosted runner** (Linux x64).
Follow the shown commands, then when configuring add the label `home-server`:

```bash
mkdir -p ~/actions-runner && cd ~/actions-runner

# Download + extract the runner. Use the exact version/URL shown on the
# "New self-hosted runner" page (Linux x64); this is only an example version:
curl -o actions-runner-linux-x64.tar.gz -L \
  https://github.com/actions/runner/releases/download/v2.328.0/actions-runner-linux-x64-2.328.0.tar.gz
tar xzf ./actions-runner-linux-x64.tar.gz

# Configure. The --token here is the short-lived RUNNER REGISTRATION TOKEN shown
# on that same GitHub page (starts with "A..."). It is NOT a personal access
# token (github_pat_...) — a PAT will not work here.


# Install as a service so it survives reboots:
sudo ./svc.sh install
sudo ./svc.sh start
sudo ./svc.sh status
```

The workflow targets `runs-on: [self-hosted, home-server]`, so the `home-server`
label is required.

---

## How a deploy works

1. You push to `main`.
2. GitHub dispatches the job to the runner on your server (starts in ~1–2s).
3. The runner checks out the repo, copies `/opt/track-wallet/secrets/.env.prod.backend`
   into the workspace, and runs `docker compose up -d --build`.
4. `backend-prod` starts via `docker-entrypoint.sh`, which runs bootstrap +
   migrations before serving.
5. A health check polls `http://localhost/api/health` until it returns ok.

Postgres data persists in the `track-wallet_db_prod_data` Docker volume across
deploys. The compose project name is pinned to `track-wallet` so containers and
volumes stay stable regardless of the runner's checkout directory.

---

## First deploy / manual deploy

You can trigger the first deploy by pushing to `main`, or run it by hand on the
server from a checkout:

```bash
cd /path/to/repo
cp /opt/track-wallet/secrets/.env.prod.backend ./.env.prod.backend
COMPOSE_PROJECT_NAME=track-wallet docker compose --profile prod up -d --build
curl -f http://localhost/api/health
```

## Troubleshooting

- **Runner offline:** `sudo ~/actions-runner/svc.sh status`.
- **Backend unhealthy:** `docker compose -p track-wallet --profile prod logs backend-prod`.
  Most likely a bad `DATABASE_URL` or missing `BETTER_AUTH_SECRET`.
- **Web login fails from the Tailscale host:** confirm `TRUSTED_ORIGINS` includes the
  exact `http://<name>.ts.net` origin you're browsing from.
- **Reset the database (destructive):**
  `docker compose -p track-wallet -f docker-compose.prod.yml down -v`.

---

## Related follow-ups (not part of the pipeline)

- **Mobile app:** point `frontend_mobile/lib/core/config/app_config.dart` at
  `http://<name>.ts.net` (phone must be on the tailnet).
- **Google OAuth:** add `http://<name>.ts.net/api/auth/callback/google` to the
  authorized redirect URIs in the Google Cloud console.
