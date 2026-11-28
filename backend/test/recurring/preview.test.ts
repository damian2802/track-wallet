import { describe, expect, it } from "vitest";
import request from "supertest";
import type { PreviewRecurringResponse } from "@project/shared-types/recurring";
import { addRecurring, app, authHeader, createUser, runSchedulerOn, setToday, type TestUser } from "../helpers.js";

const TODAY = "2026-11-22";

const preview = (user: TestUser, query: Record<string, string | number>) =>
  request(app).get("/api/recurring/preview").set(authHeader(user)).query(query);

// A monthly item on the 5th from January 2026, never ending, unless overridden.
const monthly = (query: Record<string, string | number> = {}) => ({
  frequency: "MONTHLY",
  day_of_month: 5,
  start_month: "2026-01",
  ...query,
});

describe("GET /api/recurring/preview", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/recurring/preview").query(monthly());

    expect(res.status).toBe(401);
  });

  it("gives only the first date when it never ends", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, monthly());

    expect(res.status).toBe(200);
    expect(res.body).toEqual<PreviewRecurringResponse>({
      dates: ["2026-12-05"],
      count: null,
      last_date: null,
      end_month: null,
    });
  });

  it("gives every date up to the end month", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, monthly({ day_of_month: 12, start_month: "2026-12", end_month: "2027-02" }));

    expect(res.status).toBe(200);
    expect(res.body).toEqual<PreviewRecurringResponse>({
      dates: ["2026-12-12", "2027-01-12", "2027-02-12"],
      count: 3,
      last_date: "2027-02-12",
      end_month: "2027-02",
    });
  });

  it("gives the first 4 dates, the count and the last date of a long schedule", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, monthly({ end_month: "2027-12" }));

    expect(res.body).toEqual<PreviewRecurringResponse>({
      dates: ["2026-12-05", "2027-01-05", "2027-02-05", "2027-03-05"],
      count: 13,
      last_date: "2027-12-05",
      end_month: "2027-12",
    });
  });

  it("turns a number of payments into the end month of the last one", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, monthly({ payments: 3 }));

    expect(res.body).toEqual<PreviewRecurringResponse>({
      dates: ["2026-12-05", "2027-01-05", "2027-02-05"],
      count: 3,
      last_date: "2027-02-05",
      end_month: "2027-02",
    });
  });

  it("gives no dates when the end month has none left", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, monthly({ end_month: "2026-11" }));

    expect(res.body).toEqual<PreviewRecurringResponse>({ dates: [], count: 0, last_date: null, end_month: "2026-11" });
  });

  it("uses the month of a yearly item", async () => {
    const user = await createUser();
    setToday(TODAY);

    const res = await preview(user, {
      frequency: "YEARLY",
      day_of_month: 1,
      month_of_year: 3,
      start_month: "2026-01",
      end_month: "2028-12",
    });

    expect(res.body).toEqual<PreviewRecurringResponse>({
      dates: ["2027-03-01", "2028-03-01"],
      count: 2,
      last_date: "2028-03-01",
      end_month: "2028-12",
    });
  });

  it("starts an edit after the last date the item already added", async () => {
    const user = await createUser();
    setToday("2026-11-01");
    const item = await addRecurring(user, { day_of_month: 5, start_month: "2026-01" });
    await runSchedulerOn("2026-11-05");

    const asNew = await preview(user, monthly());
    const asEdit = await preview(user, monthly({ id: item.id }));

    expect(asNew.body.dates).toEqual(["2026-11-05"]);
    expect(asEdit.body.dates).toEqual(["2026-12-05"]);
  });

  it("returns 404 for another user's item or one that doesn't exist", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const item = await addRecurring(owner);

    const theirs = await preview(other, monthly({ id: item.id }));
    const missing = await preview(owner, monthly({ id: 999999 }));

    expect(theirs.status).toBe(404);
    expect(theirs.body).toEqual({ message: "Recurring item not found" });
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ message: "Recurring item not found" });
  });

  it.each([
    ["no frequency", { day_of_month: 5, start_month: "2026-01" }, "Frequency must be MONTHLY or YEARLY"],
    ["day 0", monthly({ day_of_month: 0 }), "Day must be a whole number from 1 to 31"],
    ["a day that isn't a number", monthly({ day_of_month: "abc" }), "Day must be a whole number from 1 to 31"],
    ["month 13", { ...monthly({ frequency: "YEARLY" }), month_of_year: 13 }, "Month must be a whole number from 1 to 12"],
    ["a bad start month", monthly({ start_month: "2026-13" }), "Start month must be YYYY-MM"],
    ["a bad end month", monthly({ end_month: "2026/12" }), "End month must be YYYY-MM"],
    ["0 payments", monthly({ payments: 0 }), "Number of payments must be 1 to 600"],
    ["601 payments", monthly({ payments: 601 }), "Number of payments must be 1 to 600"],
    ["both an end month and payments", monthly({ end_month: "2027-01", payments: 3 }), "Send either end_month or payments, not both"],
    ["a month on a monthly item", monthly({ month_of_year: 3 }), "Only yearly items have a month"],
    ["a yearly item without a month", monthly({ frequency: "YEARLY" }), "A yearly item needs the month it repeats in"],
    ["30 February", { ...monthly({ frequency: "YEARLY", day_of_month: 30 }), month_of_year: 2 }, "February has only 29 days"],
    ["an end month before the start", monthly({ start_month: "2026-05", end_month: "2026-04" }), "End month can't be before the start month"],
    ["a bad id", monthly({ id: 0 }), "Invalid recurring item id"],
  ])("returns 400 for %s", async (_case, query, message) => {
    const user = await createUser();

    const res = await preview(user, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
