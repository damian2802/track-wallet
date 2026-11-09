import pg from "pg";
import { runner } from "node-pg-migrate";

// Runs once before all test files: wipes the test database and applies every
// migration in migrations/public, so tests always run against the real schema.
export default async function globalSetup() {
  const databaseUrl =
    process.env.TEST_DATABASE_URL ?? "postgres://test:test@localhost:5434/track_wallet_test";

  const dbName = new URL(databaseUrl).pathname.slice(1);
  if (!dbName.endsWith("_test")) {
    throw new Error(`Refusing to reset "${dbName}": the test database name must end in "_test".`);
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  try {
    await client.connect();
  } catch (err) {
    throw new Error(
      `Can't reach the test database at ${databaseUrl}. ` +
        `Start it with: docker compose --profile test up -d db-test\n${String(err)}`
    );
  }
  await client.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  await client.end();

  await runner({
    databaseUrl,
    dir: "migrations/public",
    direction: "up",
    migrationsTable: "pgmigrations",
    schema: "public",
    log: () => {},
  });
}
