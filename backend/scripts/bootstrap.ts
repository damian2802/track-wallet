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
