import "dotenv/config";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth, trustedOrigins } from "./auth.js";
import cors from "cors";

const app = express();

app.use(
  cors({
    origin: trustedOrigins,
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

import transactionsModule from "./api/transactions/index.js";
import dashboardModule from "./api/dashboard/index.js";
import categoriesModule from "./api/categories/index.js";
import vehiclesModule from "./api/vehicles/index.js";
import savingAccountsModule from "./api/savingAccounts/index.js";
import recurringModule from "./api/recurring/index.js";
transactionsModule(app);
dashboardModule(app);
categoriesModule(app);
vehiclesModule(app);
savingAccountsModule(app);
recurringModule(app);

export default app;
