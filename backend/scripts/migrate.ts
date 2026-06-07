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
