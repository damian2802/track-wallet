import { describe, expect, it } from "vitest";
import request from "supertest";
import type { AddRecurringDto, RecurringTransaction } from "@project/shared-types/recurring";
import { addRecurring, addSavingAccount, app, authHeader, createUser, setToday, type TestUser } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

const postRecurring = (user: { token: string }, body: object) =>
  request(app).post("/api/recurring").set(authHeader(user)).send(body);

const validBody = (user: TestUser) => ({
  category_id: user.expenseCategoryId,
  description: "Umobile",
  amount: 40,
  frequency: "MONTHLY",
  day_of_month: 5,
  start_month: "2099-01",
});

const AMOUNT_MESSAGE = "Amount must be more than 0 and up to 9,999,999,999.99, with at most 2 decimals";

describe("POST /api/recurring", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/recurring").send({});

    expect(res.status).toBe(401);
  });

  it("saves a monthly item and returns it in the list shape", async () => {
    const user = await createUser();

    const res = await postRecurring(user, {
      category_id: user.expenseCategoryId,
      description: "  Umobile  ",
      amount: 40,
      frequency: "MONTHLY",
      day_of_month: 31,
      start_month: "2099-02",
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      category_id: user.expenseCategoryId,
      category_name: "Food & Drinks",
      category_type: "EXPENSE",
      description: "Umobile",
      amount: "40.00",
      frequency: "MONTHLY",
      day_of_month: 31,
      month_of_year: null,
      start_month: "2099-02",
      end_month: null,
      // The 31st in February lands on the 28th.
      next_run_date: "2099-02-28",
      last_run_date: null,
      active: true,
      saving_account_id: null,
      saving_account_name: null,
    });
    const list = await request(app).get("/api/recurring").set(authHeader(user));
    expect(list.body).toEqual([res.body]);
  });

  it("saves a yearly item with its month and an end month", async () => {
    const user = await createUser();

    const saved = await addRecurring(user, {
      category_id: user.incomeCategoryId,
      description: "Bonus",
      amount: 1500.5,
      frequency: "YEARLY",
      day_of_month: 12,
      month_of_year: 3,
      start_month: "2099-01",
      end_month: "2105-03",
    });

    expect(saved).toMatchObject({
      category_type: "INCOME",
      amount: "1500.50",
      frequency: "YEARLY",
      day_of_month: 12,
      month_of_year: 3,
      start_month: "2099-01",
      end_month: "2105-03",
      next_run_date: "2099-03-12",
    });
  });

  it("accepts a yearly 29 February", async () => {
    const user = await createUser();

    const saved = await addRecurring(user, { frequency: "YEARLY", day_of_month: 29, month_of_year: 2, start_month: "2099-01" });

    // 2099 isn't a leap year.
    expect(saved).toMatchObject({ day_of_month: 29, month_of_year: 2, next_run_date: "2099-02-28" });
  });

  it("links a Saving item to the user's saving account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);

    const saved = await addRecurring(user, { category_id: user.savingCategoryId, saving_account_id: asnb.id });

    expect(saved).toMatchObject({ category_type: "SAVING", saving_account_id: asnb.id, saving_account_name: "ASNB" });
  });

  describe("first date (no back-fill)", () => {
    // These use the service with a fixed "today", since the API uses the real date.
    const dto = (user: TestUser, override: Partial<AddRecurringDto>): AddRecurringDto => ({
      category_id: Number(user.expenseCategoryId),
      description: "Umobile",
      amount: 40,
      frequency: "MONTHLY",
      day_of_month: 5,
      month_of_year: null,
      start_month: "2026-01",
      end_month: null,
      saving_account_id: null,
      ...override,
    });

    it.each([
      ["this month's date when it's still to come", { day_of_month: 25 }, "2026-11-25"],
      ["today when it's due today", { day_of_month: 22 }, "2026-11-22"],
      ["next month's date when this month's has passed", { day_of_month: 5 }, "2026-12-05"],
      ["the start month's date when it's in the future", { day_of_month: 10, start_month: "2027-02" }, "2027-02-10"],
      ["this month when the start month is this month", { day_of_month: 25, start_month: "2026-11" }, "2026-11-25"],
    ])("starts from %s", async (_case, override, expected) => {
      const user = await createUser();

      setToday("2026-11-22");
      const saved: RecurringTransaction = await recurringService.addRecurring(user.id, dto(user, override));

      expect(saved.next_run_date).toBe(expected);
    });

    it("is ended straight away when the end month has no date left", async () => {
      const user = await createUser();

      setToday("2026-11-22");
      const saved = await recurringService.addRecurring(user.id, dto(user, { end_month: "2026-11" }));

      expect(saved.next_run_date).toBeNull();
    });
  });

  it.each([
    ["no category", { category_id: undefined }, "Invalid category"],
    ["a zero category", { category_id: 0 }, "Invalid category"],
    ["a text category", { category_id: "abc" }, "Invalid category"],
    ["no description", { description: undefined }, "Invalid description"],
    ["a number description", { description: 5 }, "Invalid description"],
    ["a blank description", { description: "   " }, "Description must be 1 to 100 characters"],
    ["a too long description", { description: "x".repeat(101) }, "Description must be 1 to 100 characters"],
    ["no amount", { amount: undefined }, AMOUNT_MESSAGE],
    ["a zero amount", { amount: 0 }, AMOUNT_MESSAGE],
    ["a negative amount", { amount: -5 }, AMOUNT_MESSAGE],
    ["a text amount", { amount: "abc" }, AMOUNT_MESSAGE],
    ["a boolean amount", { amount: true }, AMOUNT_MESSAGE],
    ["3 decimals", { amount: 1.005 }, AMOUNT_MESSAGE],
    ["a too large amount", { amount: 10_000_000_000 }, AMOUNT_MESSAGE],
    ["no frequency", { frequency: undefined }, "Frequency must be MONTHLY or YEARLY"],
    ["a weekly frequency", { frequency: "WEEKLY" }, "Frequency must be MONTHLY or YEARLY"],
    ["no day", { day_of_month: undefined }, "Day must be a whole number from 1 to 31"],
    ["day 0", { day_of_month: 0 }, "Day must be a whole number from 1 to 31"],
    ["day 32", { day_of_month: 32 }, "Day must be a whole number from 1 to 31"],
    ["a decimal day", { day_of_month: 5.5 }, "Day must be a whole number from 1 to 31"],
    ["a text day", { day_of_month: "5" }, "Day must be a whole number from 1 to 31"],
    ["month 13", { frequency: "YEARLY", month_of_year: 13 }, "Month must be a whole number from 1 to 12"],
    ["month 0", { frequency: "YEARLY", month_of_year: 0 }, "Month must be a whole number from 1 to 12"],
    ["a month on a monthly item", { month_of_year: 3 }, "Only yearly items have a month"],
    ["a yearly item without a month", { frequency: "YEARLY" }, "A yearly item needs the month it repeats in"],
    ["31 April", { frequency: "YEARLY", day_of_month: 31, month_of_year: 4 }, "April has only 30 days"],
    ["30 February", { frequency: "YEARLY", day_of_month: 30, month_of_year: 2 }, "February has only 29 days"],
    ["no start month", { start_month: undefined }, "Start month must be YYYY-MM"],
    ["a full date as start", { start_month: "2099-01-05" }, "Start month must be YYYY-MM"],
    ["month 13 as start", { start_month: "2099-13" }, "Start month must be YYYY-MM"],
    ["an invalid end month", { end_month: "soon" }, "End month must be YYYY-MM"],
    ["an end month before the start", { end_month: "2098-12" }, "End month can't be before the start month"],
    ["a zero saving account", { saving_account_id: 0 }, "Invalid saving account"],
    ["a text saving account", { saving_account_id: "abc" }, "Invalid saving account"],
  ])("returns 400 for %s", async (_case, override, message) => {
    const user = await createUser();

    const res = await postRecurring(user, { ...validBody(user), ...override });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  it("accepts the same start and end month", async () => {
    const user = await createUser();

    const res = await postRecurring(user, { ...validBody(user), end_month: "2099-01" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ start_month: "2099-01", end_month: "2099-01", next_run_date: "2099-01-05" });
  });

  it("returns 404 for another user's category and saves nothing", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");

    const res = await postRecurring(owner, { ...validBody(owner), category_id: other.expenseCategoryId });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
    const list = await request(app).get("/api/recurring").set(authHeader(owner));
    expect(list.body).toEqual([]);
  });

  it("returns 404 for another user's saving account", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirs = await addSavingAccount(other);

    const res = await postRecurring(owner, {
      ...validBody(owner),
      category_id: owner.savingCategoryId,
      saving_account_id: theirs.id,
    });

    expect(res.status).toBe(404);
  });

  it("returns 422 for the Fuel category", async () => {
    const user = await createUser();

    const res = await postRecurring(user, { ...validBody(user), category_id: user.fuelCategoryId });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "Fuel transactions can't repeat" });
  });

  it("returns 422 for a saving account on a non-Saving category", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);

    const res = await postRecurring(user, { ...validBody(user), saving_account_id: asnb.id });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "A saving account can only be set on a Saving category" });
  });

  it("returns 422 for an archived saving account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await request(app).put(`/api/saving-accounts/${asnb.id}`).set(authHeader(user)).send({ archived: true });

    const res = await postRecurring(user, {
      ...validBody(user),
      category_id: user.savingCategoryId,
      saving_account_id: asnb.id,
    });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "This account is archived" });
  });
});
