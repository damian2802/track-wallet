# Expenses/Income Tracker — Project Setup Guide

> **For Claude:** This document contains everything needed to scaffold the full project. Follow each step in order. Create all files exactly as specified.

---

## Stack

| Layer | Technology |
|---|---|
| Backend | Express 5 + TypeScript + better-auth + PostgreSQL + node-pg-migrate |
| Frontend | React 19 + Vite + TypeScript + Bootstrap 5 + better-auth client |
| Auth | Email/password + Google OAuth |
| Infra | Docker + docker-compose + nginx reverse proxy |
| Shared | Local `@project/shared-types` package |

---

## Step 1 — Folder Structure

```bash
mkdir my-expense-tracker
cd my-expense-tracker
mkdir backend frontend-web shared-types nginx
mkdir backend/src backend/src/api backend/src/db backend/src/lib backend/src/middleware backend/src/utils backend/scripts backend/migrations backend/migrations/public
mkdir frontend-web/src frontend-web/src/features frontend-web/src/features/authentication frontend-web/src/features/authentication/components frontend-web/src/features/authentication/hooks frontend-web/src/features/authentication/api frontend-web/src/features/authentication/pages frontend-web/src/features/authentication/routes frontend-web/src/features/dashboard frontend-web/src/features/dashboard/pages frontend-web/src/features/dashboard/routes frontend-web/src/lib frontend-web/src/routes frontend-web/src/shared frontend-web/src/shared/components
mkdir shared-types/src
```

---

## Step 2 — Root `package.json`

**File:** `package.json` *(project root)*

```json
{
  "name": "my-expense-tracker",
  "version": "1.0.0",
  "scripts": {
    "prepare": "husky"
  },
  "devDependencies": {
    "husky": "^9.1.7"
  }
}
```

```bash
npm install
npx husky init
git init
```

---

## Step 3 — Root `.gitignore`

**File:** `.gitignore`

```
node_modules/
.env*
!.env*.example
dist/
```

---

## Step 4 — Shared Types

**File:** `shared-types/package.json`

```json
{
  "name": "@project/shared-types",
  "version": "1.0.0",
  "description": "Shared TypeScript types",
  "main": "src/index.ts",
  "scripts": {
    "build": "tsc"
  },
  "devDependencies": {
    "typescript": "^5.8.3"
  }
}
```

**File:** `shared-types/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Node",
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"]
}
```

**File:** `shared-types/src/index.ts`

```ts
export interface User {
  id: string;
  name: string;
  email: string;
  role: string | null;
  createdAt: Date;
}

export interface Transaction {
  id: number;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string;
  date: string;
  userId: string;
  createdAt: Date;
}
```

```bash
cd shared-types && npm install && cd ..
```

---

## Step 5 — Backend

**File:** `backend/package.json`

```json
{
  "name": "backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "migrate": "tsx scripts/migrate.ts",
    "migrate:create": "tsx scripts/migrate.ts --create",
    "bootstrap": "tsx scripts/bootstrap.ts"
  },
  "dependencies": {
    "@project/shared-types": "file:../shared-types",
    "better-auth": "^1.3.7",
    "cors": "^2.8.5",
    "dotenv": "^17.4.0",
    "express": "^5.1.0",
    "node-pg-migrate": "8.0.4",
    "pg": "^8.11.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.19",
    "@types/express": "^4.17.21",
    "@types/node": "^24.3.0",
    "@types/pg": "^8.10.0",
    "tsx": "^4.20.5",
    "typescript": "^5.9.2"
  }
}
```

```bash
cd backend && npm install && cd ..
```

**File:** `backend/tsconfig.json`

```json
{
  "compilerOptions": {
    "allowJs": true,
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "noImplicitAny": true,
    "skipLibCheck": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**File:** `backend/.gitignore`

```
node_modules/
dist/
uploads/
```

**File:** `backend/src/db/connection.ts`

```ts
import { Pool } from "pg";

let pool: Pool | null = null;

export function initializePool() {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.on("connect", (client) => {
    client.query("SET search_path TO public");
  });
  console.log("Database pool initialized");
}

export function getPool(): Pool {
  if (!pool) throw new Error("Pool not initialized. Call initializePool() first.");
  return pool;
}
```

**File:** `backend/src/auth.ts`

```ts
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { Pool } from "pg";
import { passwordValidation } from "./lib/password-validation-plugin.js";
import { google } from "better-auth/social-providers";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("connect", (client) => {
  client.query("SET search_path TO public");
});

export const auth = betterAuth({
  database: pool,
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60,
    updateAge: 60 * 10,
  },
  trustedOrigins: [
    "http://localhost",
    "http://localhost:5173",
  ],
  plugins: [
    admin(),
    passwordValidation(),
  ],
});
```

**File:** `backend/src/lib/password-validation-plugin.ts`

```ts
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";

export const passwordValidation = () => {
  return {
    id: "password-validation",
    hooks: {
      before: [
        {
          matcher: (context) =>
            context.path === "/sign-up/email" ||
            context.path === "/admin/create-user" ||
            context.path === "/reset-password" ||
            context.path === "/change-password",
          handler: createAuthMiddleware(async (ctx) => {
            const password = ctx.body?.password || ctx.body?.newPassword;
            if (!password) return { context: ctx };

            if (password.length < 8) {
              throw new APIError("BAD_REQUEST", {
                message: "Password must be at least 8 characters long",
              });
            }
            if (password.length > 128) {
              throw new APIError("BAD_REQUEST", {
                message: "Password must not exceed 128 characters",
              });
            }

            const errors: string[] = [];
            if (!/[A-Z]/.test(password)) errors.push("one uppercase letter");
            if (!/[a-z]/.test(password)) errors.push("one lowercase letter");
            if (!/[0-9]/.test(password)) errors.push("one number");

            if (errors.length > 0) {
              throw new APIError("BAD_REQUEST", {
                message: `Password must contain: ${errors.join(", ")}`,
              });
            }
            return { context: ctx };
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
};
```

**File:** `backend/src/middleware/authMiddleware.ts`

```ts
import { auth } from "../auth.js";

const requireAuth = async (req: any, res: any, next: any) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session) return res.status(401).json({ error: "Unauthorized" });
    req.user = session.user;
    next();
  } catch {
    res.status(500).json({ error: "Authentication check failed" });
  }
};

export default requireAuth;
```

**File:** `backend/src/app.ts`

```ts
import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import cors from "cors";

const app = express();

app.use(
  cors({
    origin: ["http://localhost", "http://localhost:5173"],
    credentials: true,
  })
);

// Better Auth handles all /api/auth/* routes
app.all("/api/auth/{*any}", toNodeHandler(auth));

// Express JSON middleware AFTER better-auth handler
app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// TODO: mount feature routes here
// import transactionsModule from "./api/transactions/index.js";
// transactionsModule(app);

export default app;
```

**File:** `backend/src/server.ts`

```ts
import { initializePool } from "./db/connection.js";

const PORT = process.env.PORT ?? 5000;

async function startServer() {
  try {
    initializePool();

    const { default: app } = await import("./app.js");

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
    });

    const shutdown = (signal: string) => {
      console.log(`\n${signal} received, shutting down...`);
      server.close(() => {
        console.log("Server closed");
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
```

**File:** `backend/scripts/bootstrap.ts`

```ts
import { Client } from "pg";

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL not set");

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  await client.query(`CREATE SCHEMA IF NOT EXISTS "public";`);
  console.log("Schema ready: public");

  await client.end();
  console.log("Bootstrap complete");
}

main().catch((err) => {
  console.error("Bootstrap failed:", err.message);
  process.exit(1);
});
```

**File:** `backend/scripts/migrate.ts`

```ts
import { execSync } from "child_process";
import { config } from "dotenv";

const envFile = process.argv[2]?.startsWith("--") ? undefined : process.argv[2];
if (envFile) config({ path: envFile });

const isCreate = process.argv.includes("--create");
const createName = isCreate ? process.argv[process.argv.indexOf("--create") + 1] : null;
const createSchema = isCreate ? process.argv[process.argv.indexOf("--create") + 2] : null;

async function main() {
  if (isCreate) {
    if (!createName || !createSchema) {
      console.error("Usage: npm run migrate:create -- <name> <schema>");
      process.exit(1);
    }
    const { mkdirSync, writeFileSync } = await import("fs");
    const timestamp = Date.now();
    const filename = `${timestamp}_${createName}.sql`;
    const dir = `migrations/${createSchema}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${filename}`, `-- up migration\n\n\n-- down migration\n\n`);
    console.log(`Created: ${dir}/${filename}`);
    return;
  }

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL not set");
    process.exit(1);
  }

  console.log("Migrating schema: public");
  execSync(
    `./node_modules/.bin/node-pg-migrate up --database-url-var MIGRATE_URL --migrations-dir migrations/public --schema public --migrations-schema public --create-schema`,
    { env: { ...process.env, MIGRATE_URL: dbUrl }, stdio: "inherit" }
  );
  console.log("Done: public");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
```

**File:** `backend/docker-entrypoint.sh`

```sh
#!/bin/sh
set -e
echo "Running bootstrap..."
npm run bootstrap
echo "Running migrations..."
npm run migrate
echo "Starting server..."
exec ${START_CMD:-node dist/server.js}
```

---

## Step 6 — First Migration

```bash
cd backend
npm run migrate:create -- init_transactions public
```

Open the generated file at `backend/migrations/public/<timestamp>_init_transactions.sql` and add:

```sql
-- up migration

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount NUMERIC(12, 2) NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- down migration

DROP TABLE IF EXISTS transactions;
```

```bash
cd ..
```

---

## Step 7 — Frontend

**File:** `frontend-web/package.json`

```json
{
  "name": "frontend",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@project/shared-types": "file:../shared-types",
    "axios": "^1.12.2",
    "better-auth": "^1.3.8",
    "bootstrap": "^5.3.7",
    "react": "^19.1.1",
    "react-dom": "^19.1.1",
    "react-router-dom": "^7.8.2"
  },
  "devDependencies": {
    "@eslint/js": "^9.33.0",
    "@types/node": "^24.10.1",
    "@types/react": "^19.1.10",
    "@types/react-dom": "^19.1.7",
    "@vitejs/plugin-react": "^5.0.0",
    "eslint": "^9.33.0",
    "globals": "^16.3.0",
    "typescript": "~5.8.3",
    "vite": "^7.1.2"
  }
}
```

```bash
cd frontend-web && npm install && cd ..
```

**File:** `frontend-web/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true
  },
  "include": ["src"]
}
```

**File:** `frontend-web/vite.config.ts`

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: "0.0.0.0",
  },
});
```

**File:** `frontend-web/index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Expense Tracker</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**File:** `frontend-web/src/main.tsx`

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import App from "./app";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

**File:** `frontend-web/src/app.tsx`

```tsx
import { BrowserRouter as Router } from "react-router-dom";
import AppRoutes from "./routes";

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
```

**File:** `frontend-web/src/lib/auth-client.ts`

```ts
import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_AUTH_URL,
  plugins: [adminClient()],
});

export const { signIn, signOut, signUp, useSession } = authClient;
```

**File:** `frontend-web/src/routes/ProtectedRoute.tsx`

```tsx
import { Navigate, Outlet } from "react-router-dom";
import { useSession } from "../lib/auth-client";

export default function ProtectedRoute() {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
```

**File:** `frontend-web/src/routes/index.tsx`

```tsx
import { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../shared/components/MainLayout";
import LoginPage from "../features/authentication/pages/LoginPage";
import DashboardPage from "../features/dashboard/pages/DashboardPage";

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="d-flex justify-content-center align-items-center vh-100">
          <div className="spinner-border text-primary" />
        </div>
      }
    >
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Route>

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
```

**File:** `frontend-web/src/shared/components/MainLayout.tsx`

```tsx
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function MainLayout() {
  return (
    <div className="d-flex" style={{ minHeight: "100vh" }}>
      <Sidebar />
      <main className="flex-grow-1 p-4 bg-light">
        <Outlet />
      </main>
    </div>
  );
}
```

**File:** `frontend-web/src/shared/components/Sidebar.tsx`

```tsx
import { NavLink } from "react-router-dom";
import { signOut } from "../../lib/auth-client";

export default function Sidebar() {
  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/login";
  };

  return (
    <nav
      className="d-flex flex-column p-3 bg-dark text-white"
      style={{ width: "240px", minHeight: "100vh" }}
    >
      <h5 className="mb-4 fw-bold text-center">ExpenseTracker</h5>

      <ul className="nav nav-pills flex-column mb-auto gap-1">
        <li className="nav-item">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-link text-white ${isActive ? "active bg-primary" : ""}`
            }
          >
            Dashboard
          </NavLink>
        </li>
        {/* Add more nav items here as you build features */}
      </ul>

      <hr className="text-secondary" />
      <button
        className="btn btn-outline-light btn-sm w-100"
        onClick={handleSignOut}
      >
        Sign Out
      </button>
    </nav>
  );
}
```

**File:** `frontend-web/src/features/authentication/api/authApi.ts`

```ts
import { signIn, signUp } from "../../../lib/auth-client";

export const loginWithEmail = (email: string, password: string) =>
  signIn.email({ email, password });

export const loginWithGoogle = () =>
  signIn.social({ provider: "google", callbackURL: "/dashboard" });

export const registerWithEmail = (name: string, email: string, password: string) =>
  signUp.email({ name, email, password });
```

**File:** `frontend-web/src/features/authentication/hooks/useLogin.ts`

```ts
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithEmail, loginWithGoogle } from "../api/authApi";

export function useLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const result = await loginWithEmail(email, password);
      if (result.error) {
        setError(result.error.message ?? "Login failed");
      } else {
        navigate("/dashboard");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    await loginWithGoogle();
  };

  return {
    email, setEmail,
    password, setPassword,
    error, isLoading,
    handleSubmit, handleGoogleSignIn,
  };
}
```

**File:** `frontend-web/src/features/authentication/components/LoginForm.tsx`

```tsx
import React from "react";

interface LoginFormProps {
  email: string;
  password: string;
  error: string;
  isLoading: boolean;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onGoogleSignIn: () => void;
}

export function LoginForm({
  email, password, error, isLoading,
  onEmailChange, onPasswordChange, onSubmit, onGoogleSignIn,
}: LoginFormProps) {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="card shadow-sm" style={{ width: "100%", maxWidth: "420px" }}>
        <div className="card-body p-4">
          <h4 className="card-title text-center mb-1 fw-bold">Welcome Back</h4>
          <p className="text-center text-muted small mb-4">
            Sign in to your expense tracker
          </p>

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit}>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="email"
              />
            </div>

            <div className="mb-3">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                id="password"
                type="password"
                className="form-control"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="d-flex align-items-center my-3">
            <hr className="flex-grow-1" />
            <span className="px-2 text-muted small">OR</span>
            <hr className="flex-grow-1" />
          </div>

          <button
            type="button"
            className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={onGoogleSignIn}
            disabled={isLoading}
          >
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
              <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
              <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707 0-.593.102-1.17.282-1.709V4.958H.957C.347 6.173 0 7.548 0 9c0 1.452.348 2.827.957 4.042l3.007-2.335z"/>
              <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
            </svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}
```

**File:** `frontend-web/src/features/authentication/pages/LoginPage.tsx`

```tsx
import { useSession } from "../../../lib/auth-client";
import { Navigate } from "react-router-dom";
import { useLogin } from "../hooks/useLogin";
import { LoginForm } from "../components/LoginForm";

export default function LoginPage() {
  const { data: session, isPending } = useSession();
  const login = useLogin();

  if (isPending) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (session?.user) return <Navigate to="/dashboard" replace />;

  return (
    <LoginForm
      email={login.email}
      password={login.password}
      error={login.error}
      isLoading={login.isLoading}
      onEmailChange={login.setEmail}
      onPasswordChange={login.setPassword}
      onSubmit={login.handleSubmit}
      onGoogleSignIn={login.handleGoogleSignIn}
    />
  );
}
```

**File:** `frontend-web/src/features/dashboard/pages/DashboardPage.tsx`

```tsx
import { useSession } from "../../../lib/auth-client";

export default function DashboardPage() {
  const { data: session } = useSession();

  return (
    <div>
      <h4 className="mb-4">Dashboard</h4>
      <div className="row g-3">
        <div className="col-md-4">
          <div className="card border-success">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-success">Total Income</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-danger">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-danger">Total Expenses</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-primary">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-primary">Balance</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 alert alert-info">
        Logged in as <strong>{session?.user?.email}</strong>
      </div>
    </div>
  );
}
```

---

## Step 8 — Docker Files

**File:** `Dockerfile.backend`

```dockerfile
FROM node:24-alpine AS dev
WORKDIR /shared-types
COPY shared-types/package*.json ./
RUN npm install
COPY shared-types/ ./

WORKDIR /app
COPY backend/package*.json ./
RUN npm install
COPY backend/ .
ENV START_CMD="npm run dev"
COPY backend/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh
CMD ["/bin/sh", "/app/docker-entrypoint.sh"]

FROM node:24-alpine AS prod
WORKDIR /shared-types
COPY shared-types/package*.json ./
RUN npm install
COPY shared-types/ ./
RUN npm run build

WORKDIR /app
COPY backend/package*.json ./
COPY backend/ ./
RUN npm ci
RUN npm run build
RUN npm prune --omit=dev

COPY backend/docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

USER node
CMD ["/bin/sh", "/app/docker-entrypoint.sh"]
```

**File:** `Dockerfile.frontend`

```dockerfile
FROM node:24-alpine AS dev
WORKDIR /app
COPY frontend-web/package*.json ./
RUN npm install
COPY frontend-web/ ./
COPY shared-types/ ../shared-types/
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM node:24-alpine AS build
WORKDIR /shared-types
COPY shared-types/package*.json ./
RUN npm install
COPY shared-types/ ./
RUN npm run build

WORKDIR /app
COPY frontend-web/package*.json ./
RUN npm install
COPY frontend-web/ ./
RUN npm run build

FROM nginx:alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
COPY frontend-web/nginx.conf /etc/nginx/conf.d/default.conf
CMD ["nginx", "-g", "daemon off;"]
```

**File:** `docker-compose.yml`

```yaml
services:
  nginx-dev:
    image: nginx:latest
    container_name: nginx-dev
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.dev.conf:/etc/nginx/conf.d/default.conf
    depends_on:
      - frontend-dev
      - backend-dev
    profiles:
      - dev
    restart: unless-stopped

  backend-dev:
    build:
      context: .
      dockerfile: Dockerfile.backend
      target: dev
    container_name: backend-dev
    volumes:
      - ./backend:/app
      - ./shared-types:/shared-types
      - backend_dev_node_modules:/app/node_modules
    expose:
      - "5000"
    env_file:
      - .env.dev.backend
    depends_on:
      - db-dev
    profiles:
      - dev
    restart: unless-stopped

  frontend-dev:
    build:
      context: .
      dockerfile: Dockerfile.frontend
      target: dev
    container_name: frontend-dev
    volumes:
      - ./frontend-web:/app
      - ./shared-types:/shared-types
      - frontend_dev_node_modules:/app/node_modules
    expose:
      - "3000"
    env_file:
      - .env.dev.frontend
    depends_on:
      - backend-dev
    profiles:
      - dev
    restart: unless-stopped

  db-dev:
    image: postgres:16
    container_name: db-dev
    env_file:
      - .env.dev.backend
    ports:
      - "5432:5432"
    volumes:
      - db_dev_data:/var/lib/postgresql/data
    profiles:
      - dev
    restart: unless-stopped

volumes:
  db_dev_data:
  backend_dev_node_modules:
  frontend_dev_node_modules:
```

**File:** `nginx/nginx.dev.conf`

```nginx
server {
    listen 80;

    location / {
        proxy_pass http://frontend-dev:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;
    }

    location /api/ {
        proxy_pass http://backend-dev:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## Step 9 — Environment Files

**File:** `.env.dev.backend.example`

```env
NODE_ENV=development
PORT=5000

POSTGRES_USER=appuser
POSTGRES_PASSWORD=yourpassword
POSTGRES_DB=expense_tracker
DATABASE_URL=postgresql://appuser:yourpassword@db-dev:5432/expense_tracker

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost/api/auth
```

**File:** `.env.dev.frontend.example`

```env
VITE_AUTH_URL=http://localhost/api/auth
VITE_API_URL=http://localhost/api
```

```bash
# Copy and fill in secrets
cp .env.dev.backend.example .env.dev.backend
cp .env.dev.frontend.example .env.dev.frontend

# Generate BETTER_AUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## Step 10 — Google OAuth Setup

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project (or select existing)
3. Go to **APIs & Services → Credentials**
4. Click **Create Credentials → OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Add Authorized redirect URI: `http://localhost/api/auth/callback/google`
7. Copy the **Client ID** and **Client Secret** into `.env.dev.backend`

---

## Step 11 — Run the Project

```bash
docker compose --profile dev up --build
```

Open [http://localhost](http://localhost) in your browser.

---

## Step 12 — Create the First Admin User

After containers are running, connect to the DB and promote your user:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'your@email.com';
```

---

## Final Folder Structure

```
my-expense-tracker/
├── backend/
│   ├── migrations/public/
│   │   └── <timestamp>_init_transactions.sql
│   ├── scripts/
│   │   ├── bootstrap.ts
│   │   └── migrate.ts
│   ├── src/
│   │   ├── api/              ← add feature modules here
│   │   ├── db/connection.ts
│   │   ├── lib/password-validation-plugin.ts
│   │   ├── middleware/authMiddleware.ts
│   │   ├── app.ts
│   │   ├── auth.ts
│   │   └── server.ts
│   ├── docker-entrypoint.sh
│   ├── package.json
│   └── tsconfig.json
├── frontend-web/
│   ├── src/
│   │   ├── features/
│   │   │   ├── authentication/
│   │   │   └── dashboard/
│   │   ├── lib/auth-client.ts
│   │   ├── routes/
│   │   ├── shared/components/
│   │   ├── app.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── shared-types/src/index.ts
├── nginx/nginx.dev.conf
├── .env.dev.backend
├── .env.dev.frontend
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.frontend
└── package.json
```

---

## Adding a New Feature (e.g., Transactions)

1. Create `backend/src/api/transactions/` with routes / controllers / services
2. Mount it in `backend/src/app.ts`
3. Create a migration: `npm run migrate:create -- add_transactions public`
4. Add frontend feature under `frontend-web/src/features/transactions/`
