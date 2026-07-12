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
