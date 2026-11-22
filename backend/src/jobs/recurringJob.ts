// backend\src\jobs\recurringJob.ts
// Adds the due recurring transactions once at startup and then every hour.
// Started from server.ts only (not app.ts), so tests never run it.
import * as recurringService from "../api/recurring/services/recurringServices.js";
import { errorMessage } from "../utils/httpError.js";

const ONE_HOUR = 60 * 60 * 1000;

let running = false;

const runOnce = async () => {
  // Skip a run if the last one is still going (each date is only added once anyway).
  if (running) return;
  running = true;
  try {
    const created = await recurringService.createDueTransactions();
    if (created > 0) console.log(`recurringJob: added ${created} recurring transaction(s)`);
  } catch (err) {
    console.error(`recurringJob: ${errorMessage(err)}`);
  } finally {
    running = false;
  }
};

/** Starts the job; returns a function that stops it (used on shutdown). */
export const startRecurringJob = (): (() => void) => {
  void runOnce();
  const timer = setInterval(() => void runOnce(), ONE_HOUR);
  return () => clearInterval(timer);
};
