import { describe, expect, it } from "vitest";
import {
  addDays,
  dueDateInMonth,
  listDueDates,
  maxDaysInMonth,
  monthEnd,
  monthStart,
  nextDueDate,
  toScheduleRule,
  todayInMalaysia,
} from "../../src/api/recurring/utils/schedule.js";

// Pure date maths from src/api/recurring/utils/schedule.ts (the scheduler and the preview), no
// database: the API tests build on these rules.

const monthly = (dayOfMonth: number, startMonth: string, endMonth: string | null = null) =>
  toScheduleRule({ frequency: "MONTHLY", day_of_month: dayOfMonth, month_of_year: null, start_month: startMonth, end_month: endMonth });

const yearly = (dayOfMonth: number, monthOfYear: number, startMonth: string, endMonth: string | null = null) =>
  toScheduleRule({ frequency: "YEARLY", day_of_month: dayOfMonth, month_of_year: monthOfYear, start_month: startMonth, end_month: endMonth });

describe("recurring schedule", () => {
  it("turns months into the first and last day of the month", () => {
    expect(monthStart("2026-12")).toBe("2026-12-01");
    expect(monthEnd("2027-02")).toBe("2027-02-28");
    expect(monthEnd("2028-02")).toBe("2028-02-29");
    expect(monthEnd("2026-12")).toBe("2026-12-31");
    expect(monthly(12, "2026-12", "2027-02")).toEqual({
      frequency: "MONTHLY",
      day_of_month: 12,
      month_of_year: null,
      start_date: "2026-12-01",
      end_date: "2027-02-28",
    });
  });

  it("drops the month of a monthly rule", () => {
    expect(
      toScheduleRule({ frequency: "MONTHLY", day_of_month: 5, month_of_year: 3, start_month: "2026-01", end_month: null })
        .month_of_year
    ).toBeNull();
  });

  it.each([
    ["the start month's date when it's after today", monthly(5, "2026-12"), "2026-11-22", "2026-12-05"],
    ["this month's date when it's still to come", monthly(25, "2026-01"), "2026-11-22", "2026-11-25"],
    ["today when it's due today", monthly(22, "2026-01"), "2026-11-22", "2026-11-22"],
    ["next month's date when this month's has passed", monthly(5, "2026-01"), "2026-11-22", "2026-12-05"],
    ["January after December", monthly(5, "2026-01"), "2026-12-22", "2027-01-05"],
    ["the last day of February for the 31st", monthly(31, "2026-01"), "2026-02-01", "2026-02-28"],
    ["29 February in a leap year for the 31st", monthly(31, "2026-01"), "2028-02-01", "2028-02-29"],
    ["30 April for the 31st", monthly(31, "2026-01"), "2026-04-01", "2026-04-30"],
    ["the 31st again after a short month", monthly(31, "2026-01"), "2026-03-01", "2026-03-31"],
    ["the 31st when the start month is February", monthly(31, "2026-02"), "2026-01-01", "2026-02-28"],
    ["this year's date when it's still to come", yearly(12, 12, "2025-01"), "2026-11-22", "2026-12-12"],
    ["next year's date when this year's has passed", yearly(12, 3, "2025-01"), "2026-11-22", "2027-03-12"],
    ["next year's date when the start month is after the month", yearly(12, 3, "2026-06"), "2026-01-01", "2027-03-12"],
    ["28 February for a yearly 29 February outside leap years", yearly(29, 2, "2028-01"), "2029-01-01", "2029-02-28"],
    ["29 February for a yearly 29 February in a leap year", yearly(29, 2, "2028-01"), "2031-03-01", "2032-02-29"],
  ])("nextDueDate gives %s", (_case, rule, from, expected) => {
    expect(nextDueDate(rule, from)).toBe(expected);
  });

  it("includes the whole end month, and gives null after it", () => {
    // 12th from Dec 2026 until Feb 2027: February is included.
    expect(nextDueDate(monthly(12, "2026-12", "2027-02"), "2027-02-01")).toBe("2027-02-12");
    expect(nextDueDate(monthly(12, "2026-12", "2027-02"), "2027-02-13")).toBeNull();
    // The 31st until February lands on the 28th, inside the end month.
    expect(nextDueDate(monthly(31, "2026-12", "2027-02"), "2027-02-01")).toBe("2027-02-28");
  });

  it("listDueDates gives the dates up to the end month, or up to max", () => {
    expect(listDueDates(monthly(12, "2026-12", "2027-02"), "2026-11-22", 10)).toEqual([
      "2026-12-12",
      "2027-01-12",
      "2027-02-12",
    ]);
    expect(listDueDates(monthly(5, "2026-01"), "2026-11-22", 3)).toEqual(["2026-12-05", "2027-01-05", "2027-02-05"]);
    expect(listDueDates(monthly(5, "2026-01", "2026-11"), "2026-11-22", 10)).toEqual([]);
    expect(listDueDates(yearly(12, 12, "2026-01", "2028-12"), "2026-01-01", 10)).toEqual([
      "2026-12-12",
      "2027-12-12",
      "2028-12-12",
    ]);
  });

  it.each([
    ["a monthly item's date", monthly(31, "2026-01"), "2026-02-01", "2026-02-28"],
    ["nothing before the start month", monthly(10, "2026-05"), "2026-04-01", null],
    ["the date in the start month", monthly(10, "2026-05"), "2026-05-01", "2026-05-10"],
    ["the date in the end month", monthly(10, "2026-01", "2026-03"), "2026-03-01", "2026-03-10"],
    ["nothing after the end month", monthly(10, "2026-01", "2026-03"), "2026-04-01", null],
    ["a yearly item's date in its month", yearly(12, 3, "2025-01"), "2026-03-01", "2026-03-12"],
    ["nothing for a yearly item in another month", yearly(12, 3, "2025-01"), "2026-04-01", null],
  ])("dueDateInMonth gives %s", (_case, rule, month, expected) => {
    expect(dueDateInMonth(rule, month)).toBe(expected);
  });

  it("maxDaysInMonth allows 29 February", () => {
    expect([1, 2, 4, 12].map(maxDaysInMonth)).toEqual([31, 29, 30, 31]);
  });

  it("addDays crosses month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-11-22", 6)).toBe("2026-11-28");
  });

  it("todayInMalaysia is the Malaysian date, 8 hours ahead of UTC", () => {
    expect(todayInMalaysia(new Date("2026-11-21T15:59:00Z"))).toBe("2026-11-21");
    expect(todayInMalaysia(new Date("2026-11-21T16:00:00Z"))).toBe("2026-11-22");
  });
});
