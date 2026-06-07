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

import transactionsModule from "./api/transactions/index.js";
transactionsModule(app);

export default app;
