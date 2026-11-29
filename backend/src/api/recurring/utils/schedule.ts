// backend\src\api\recurring\utils\schedule.ts
// Date maths for recurring items: the scheduler, create/update and the form
// preview (GET /api/recurring/preview) all use it. Dates are YYYY-MM-DD and
// months YYYY-MM strings, which sort and compare correctly as plain text.
// The mobile app has a Dart copy (frontend_mobile/lib/features/recurring/utils/recurring_schedule.dart).
import type { RecurringFrequency } from "@project/shared-types/recurring";

// An item's schedule with its months turned into dates: start_date is the 1st
// of the start month, end_date the last day of the end month (null = no end).
export interface ScheduleRule {
  frequency: RecurringFrequency;
  day_of_month: number;
  /** 1-12, only for YEARLY. */
  month_of_year: number | null;
  start_date: string;
  end_date: string | null;
}

// What an item is set up with (as the API sends and receives it).
export interface ScheduleMonths {
  frequency: RecurringFrequency;
  day_of_month: number;
  month_of_year: number | null;
  start_month: string;
  end_month: string | null;
}

const TIME_ZONE = "Asia/Kuala_Lumpur";

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number) => String(n).padStart(2, "0");
const toDay = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;

const parts = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
};

/** Today's date in Malaysia, so an item due on the 5th is added from midnight on the 5th local time. */
export const todayInMalaysia = (now: Date = new Date()): string => {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
};

export const addDays = (date: string, days: number): string => {
  const { year, month, day } = parts(date);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

/** month is 1-12. */
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** The most days a month can have (29 for February), for checking a yearly day. */
export const maxDaysInMonth = (month: number) => daysInMonth(2000, month);

/** The due date in a month: day 29-31 lands on the last day of shorter months. */
const dueInMonth = (year: number, month: number, day_of_month: number) =>
  toDay(year, month, Math.min(day_of_month, daysInMonth(year, month)));

/** "2026-12" → "2026-12-01". */
export const monthStart = (month: string) => `${month}-01`;

/** "2027-02" → "2027-02-28". */
export const monthEnd = (month: string) => {
  const { year, month: m } = parts(`${month}-01`);
  return toDay(year, m, daysInMonth(year, m));
};

export const toScheduleRule = (s: ScheduleMonths): ScheduleRule => ({
  frequency: s.frequency,
  day_of_month: s.day_of_month,
  month_of_year: s.frequency === "YEARLY" ? s.month_of_year : null,
  start_date: monthStart(s.start_month),
  end_date: s.end_month === null ? null : monthEnd(s.end_month),
});

/**
 * The first due date on or after `from` (and on or after the start date), or
 * null when that's past the end date.
 */
export const nextDueDate = (rule: ScheduleRule, from: string): string | null => {
  const lower = from > rule.start_date ? from : rule.start_date;
  const { year, month } = parts(lower);

  let due: string;
  if (rule.frequency === "MONTHLY") {
    due = dueInMonth(year, month, rule.day_of_month);
    if (due < lower) {
      const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
      due = dueInMonth(next.year, next.month, rule.day_of_month);
    }
  } else {
    const dueMonth = rule.month_of_year ?? 1;
    due = dueInMonth(year, dueMonth, rule.day_of_month);
    if (due < lower) due = dueInMonth(year + 1, dueMonth, rule.day_of_month);
  }

  return rule.end_date !== null && due > rule.end_date ? null : due;
};

/**
 * The due dates from `from` on, up to `max` of them (fewer when the end date
 * comes first). For previews: "3 transactions: 12 Dec, 12 Jan, 12 Feb".
 */
export const listDueDates = (rule: ScheduleRule, from: string, max: number): string[] => {
  const dates: string[] = [];
  let next = nextDueDate(rule, from);
  while (next !== null && dates.length < max) {
    dates.push(next);
    next = nextDueDate(rule, addDays(next, 1));
  }
  return dates;
};

/** The item's due date in a month (month is YYYY-MM-01), or null when it has none there. */
export const dueDateInMonth = (rule: ScheduleRule, month: string): string | null => {
  const { year, month: m } = parts(month);
  if (rule.frequency === "YEARLY" && rule.month_of_year !== m) return null;

  const due = dueInMonth(year, m, rule.day_of_month);
  if (due < rule.start_date) return null;
  if (rule.end_date !== null && due > rule.end_date) return null;
  return due;
};

/** The date an existing item's next run is worked out from: today, but never a date it already added. */
export const firstRunFrom = (last_run_date: string | null, today: string): string => {
  if (last_run_date === null) return today;
  const afterLastRun = addDays(last_run_date, 1);
  return afterLastRun > today ? afterLastRun : today;
};
