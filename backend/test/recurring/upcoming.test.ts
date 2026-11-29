import { describe, expect, it } from "vitest";
import request from "supertest";
import type { AddRecurringDto } from "@project/shared-types/recurring";
import { todayInMalaysia } from "../../src/api/recurring/utils/schedule.js";
import { addRecurring, app, authHeader, createUser, setToday, type TestUser } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

// The contents use the service with a fixed "today" (setToday), since the API uses the real date.
const TODAY = "2026-11-22";

const add = (user: TestUser, dto: Partial<AddRecurringDto>) => {
  setToday(TODAY);
  return recurringService.addRecurring(user.id, {
    category_id: Number(user.expenseCategoryId),
    description: "Umobile",
    amount: 40,
    frequency: "MONTHLY",
    day_of_month: 25,
    month_of_year: null,
    start_month: "2026-01",
    end_month: null,
    saving_account_id: null,
    ...dto,
  });
};

describe("GET /api/recurring/upcoming", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/recurring/upcoming");

    expect(res.status).toBe(401);
  });

  it("returns nothing due and zero totals for a new user", async () => {
    const user = await createUser();

    const res = await request(app).get("/api/recurring/upcoming").set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      items: [],
      month: `${todayInMalaysia().slice(0, 7)}-01`,
      month_income: 0,
      month_expense: 0,
      month_saving: 0,
    });
  });

  it.each([
    ["0", "days must be a whole number from 1 to 31"],
    ["32", "days must be a whole number from 1 to 31"],
    ["1.5", "days must be a whole number from 1 to 31"],
    ["abc", "days must be a whole number from 1 to 31"],
  ])("returns 400 for days=%s", async (days, message) => {
    const user = await createUser();

    const res = await request(app).get("/api/recurring/upcoming").query({ days }).set(authHeader(user));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  it("lists active items due in the next days, soonest first, with this month's totals", async () => {
    const user = await createUser();
    const umobile = await add(user, { description: "Umobile", amount: 40, day_of_month: 25 });
    const ptptn = await add(user, { description: "PTPTN", amount: 150, day_of_month: 23 });
    await add(user, { description: "Next week", day_of_month: 29 });
    const salary = await add(user, {
      category_id: Number(user.incomeCategoryId),
      description: "Salary",
      amount: 4000,
      day_of_month: 28,
    });
    await add(user, {
      category_id: Number(user.savingCategoryId),
      description: "ASNB",
      amount: 300,
      day_of_month: 10,
    });
    // Yearly in another month: not in this month's totals.
    await add(user, { description: "Insurance", amount: 900, frequency: "YEARLY", day_of_month: 1, month_of_year: 3 });
    const off = await add(user, { description: "Off", day_of_month: 24 });
    setToday(TODAY);
    await recurringService.updateRecurring(user.id, { id: Number(off.id), active: false });

    const res = await recurringService.getUpcomingRecurring(user.id, { days: 7 });

    expect(res).toEqual({
      items: [
        { recurring_id: ptptn.id, description: "PTPTN", category_name: "Food & Drinks", category_type: "EXPENSE", amount: "150.00", due_date: "2026-11-23" },
        { recurring_id: umobile.id, description: "Umobile", category_name: "Food & Drinks", category_type: "EXPENSE", amount: "40.00", due_date: "2026-11-25" },
        { recurring_id: salary.id, description: "Salary", category_name: "Salary", category_type: "INCOME", amount: "4000.00", due_date: "2026-11-28" },
      ],
      month: "2026-11-01",
      month_income: 4000,
      // Umobile + PTPTN + Next week (the not active one isn't counted).
      month_expense: 230,
      month_saving: 300,
    });
  });

  it("only includes the signed-in user's items", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    await add(other, { day_of_month: 23 });
    await addRecurring(owner);

    setToday(TODAY);
    const res = await recurringService.getUpcomingRecurring(owner.id, { days: 7 });

    expect(res.items).toEqual([]);
    expect(res.month_expense).toBe(0);
  });
});
