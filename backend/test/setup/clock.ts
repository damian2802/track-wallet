import { beforeEach, vi } from "vitest";
import { todayInMalaysia } from "@project/shared-types/recurring";

// The one mock in the suite: "today" for the recurring scheduler. The services read
// todayInMalaysia() themselves, so a test that needs a fixed day calls setToday()
// from helpers.ts. Everything else (sessions, Postgres NOW(), timers) keeps the real time.
vi.mock("@project/shared-types/recurring", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@project/shared-types/recurring")>();
  return { ...actual, todayInMalaysia: vi.fn(actual.todayInMalaysia) };
});

// Back to the real date before every test, so a setToday() never leaks into the next one.
beforeEach(async () => {
  const actual = await vi.importActual<typeof import("@project/shared-types/recurring")>(
    "@project/shared-types/recurring"
  );
  vi.mocked(todayInMalaysia).mockImplementation(actual.todayInMalaysia);
});
