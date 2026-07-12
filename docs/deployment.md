# Deployment — Ubuntu home server (via Tailscale)

Pushing to `main` automatically deploys the full stack (web + backend + Postgres)
to the home server using a **self-hosted GitHub Actions runner**. The runner lives
on the server and only makes outbound connections to GitHub, so nothing needs to be
exposed to the internet and no SSH/Tailscale keys are stored in GitHub.

The pieces:

- `.github/workflows/deploy.yml` — runs on the self-hosted runner on push to `main`.
- `docker-compose.prod.yml` — `frontend-prod` (nginx: SPA + `/api` proxy, port 80),
  `backend-prod` (node, internal 5000), `db-prod` (Postgres, internal, named volume).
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

### 2. Find your Tailscale hostname

```bash
tailscale status        # note this machine's name
tailscale cert --help   # (optional) MagicDNS name looks like: track-wallet.<tailnet>.ts.net
```

Use that `http://<name>.ts.net` value for `BETTER_AUTH_URL` and `TRUSTED_ORIGINS` below.

### 3. Create the production secrets file

```bash
sudo mkdir -p /opt/track-wallet/secrets
sudo cp /path/to/repo/.env.prod.backend.example /opt/track-wallet/secrets/.env.prod.backend
sudo nano /opt/track-wallet/secrets/.env.prod.backend
```

Fill in real values:
- `POSTGRES_PASSWORD` and the matching password inside `DATABASE_URL`.
- `BETTER_AUTH_SECRET` — generate with `openssl rand -base64 32`.
- `BETTER_AUTH_URL=http://<name>.ts.net/api/auth`
- `TRUSTED_ORIGINS=http://<name>.ts.net`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` if using Google login (optional).

Lock it down: `sudo chmod 600 /opt/track-wallet/secrets/.env.prod.backend`.

### 4. Install the self-hosted GitHub Actions runner

In GitHub: **repo → Settings → Actions → Runners → New self-hosted runner** (Linux x64).
Follow the shown commands, then when configuring add the label `home-server`:

```bash
mkdir -p ~/actions-runner && cd ~/actions-runner
# ...curl download command from the GitHub page...
./config.sh --url https://github.com/damian2802/track-wallet \
            --token <TOKEN_FROM_GITHUB> \
            --labels home-server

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
COMPOSE_PROJECT_NAME=track-wallet docker compose -f docker-compose.prod.yml up -d --build
curl -f http://localhost/api/health
```

## Troubleshooting

- **Runner offline:** `sudo ~/actions-runner/svc.sh status`.
- **Backend unhealthy:** `docker compose -p track-wallet -f docker-compose.prod.yml logs backend-prod`.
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
