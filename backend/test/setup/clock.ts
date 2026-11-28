import { beforeEach, vi } from "vitest";
import { todayInMalaysia } from "../../src/api/recurring/utils/schedule.js";

// The one mock in the suite: "today" for the recurring module. The services read
// todayInMalaysia() themselves, so a test that needs a fixed day calls setToday()
// from helpers.ts. Everything else (sessions, Postgres NOW(), timers) keeps the real time.
vi.mock("../../src/api/recurring/utils/schedule.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/api/recurring/utils/schedule.js")>();
  return { ...actual, todayInMalaysia: vi.fn(actual.todayInMalaysia) };
});

// Back to the real date before every test, so a setToday() never leaks into the next one.
beforeEach(async () => {
  const actual = await vi.importActual<typeof import("../../src/api/recurring/utils/schedule.js")>(
    "../../src/api/recurring/utils/schedule.js"
  );
  vi.mocked(todayInMalaysia).mockImplementation(actual.todayInMalaysia);
});
