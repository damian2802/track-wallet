import { afterAll, beforeEach } from "vitest";
import { getPool, initializePool } from "../../src/db/connection.js";

// Runs before each test file, before it imports the app: auth.ts calls
// getPool() as soon as it's imported, just like server.ts arranges in prod.
initializePool();

// Every test starts with an empty database. Deleting users cascades to their
// sessions, accounts, categories and transactions.
beforeEach(async () => {
  await getPool().query(`TRUNCATE "user", verification RESTART IDENTITY CASCADE`);
});

afterAll(async () => {
  await getPool().end();
});
