import { defineConfig } from "vitest/config";

// Integration tests: real Express app + real Postgres (the db-test container).
// Start the database first: docker compose --profile test up -d db-test
//
// Only TEST_DATABASE_URL is read, never DATABASE_URL, so a dev/prod URL in your
// shell can't be picked up by accident. setup/globalSetup.ts also refuses any
// database whose name doesn't end in "_test".
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? "postgres://test:test@localhost:5434/track_wallet_test";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/setup/globalSetup.ts"],
    setupFiles: ["test/setup/db.ts", "test/setup/clock.ts"],
    // All test files share one database, so run them one at a time.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl,
      BETTER_AUTH_SECRET: "test-secret-not-for-production-0123456789",
      BETTER_AUTH_URL: "http://localhost",
      TRUSTED_ORIGINS: "http://localhost",
    },
  },
});
