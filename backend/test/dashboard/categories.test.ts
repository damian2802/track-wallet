import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetCategoryBreakdownResponse } from "@project/shared-types/dashboard";
import {
  addCategory,
  addFill,
  addSaving,
  addTransaction,
  addVehicle,
  app,
  authHeader,
  createUser,
  type TestUser,
} from "../helpers.js";

const getBreakdown = (user: TestUser, query: Record<string, string> = {}) =>
  request(app).get("/api/dashboard/categories").set(authHeader(user)).query(query);

/** A default category's id by name. */
const categoryId = (user: TestUser, name: string) => {
  const found = user.categories.find((c) => c.category_name === name);
  if (!found) throw new Error(`no default category ${name}`);
  return found.id;
};

describe("GET /api/dashboard/categories", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/dashboard/categories");

    expect(res.status).toBe(401);
  });

  it("returns an empty expense breakdown for a new user", async () => {
    const user = await createUser();

    const res = await getBreakdown(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ type: "EXPENSE", month: null, total: 0, categories: [] });
  });

  it("splits expenses per category, largest first, with share and a colour slot", async () => {
    const user = await createUser();
    const food = user.expenseCategoryId;
    const subscription = categoryId(user, "Subscription");
    await addTransaction(user, { category_id: food, amount: 50, transaction_date: "2026-11-01" });
    await addTransaction(user, { category_id: food, amount: 25.5, transaction_date: "2026-11-02" });
    await addTransaction(user, { category_id: subscription, amount: 40, transaction_date: "2026-11-05" });
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 4000, transaction_date: "2026-11-25" });

    const res = await getBreakdown(user, { type: "EXPENSE" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: "EXPENSE",
      month: null,
      total: 115.5,
      categories: [
        // Default expense categories in creation order: Subscription 1, Debt 2, Food & Drinks 3...
        { category_id: food, category_name: "Food & Drinks", total: 75.5, transaction_count: 2, share: 65.4, color_slot: 3 },
        { category_id: subscription, category_name: "Subscription", total: 40, transaction_count: 1, share: 34.6, color_slot: 1 },
      ],
    });
  });

  it("splits income with type=INCOME", async () => {
    const user = await createUser();
    const side = await addCategory(user, { category_name: "Side job", category_type: "INCOME" });
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 4000 });
    await addTransaction(user, { category_id: side.id, amount: 1000 });
    await addTransaction(user, { amount: 12.5 });

    const res = await getBreakdown(user, { type: "INCOME" });

    expect(res.body).toEqual({
      type: "INCOME",
      month: null,
      total: 5000,
      categories: [
        { category_id: user.incomeCategoryId, category_name: "Salary", total: 4000, transaction_count: 1, share: 80, color_slot: 1 },
        { category_id: side.id, category_name: "Side job", total: 1000, transaction_count: 1, share: 20, color_slot: 2 },
      ],
    });
  });

  it("only counts the month asked for, including its first and last day", async () => {
    const user = await createUser();
    await addTransaction(user, { amount: 10, transaction_date: "2026-10-31" });
    await addTransaction(user, { amount: 20, transaction_date: "2026-11-01" });
    await addTransaction(user, { amount: 30, transaction_date: "2026-11-30" });
    await addTransaction(user, { amount: 40, transaction_date: "2026-12-01" });

    const res = await getBreakdown(user, { month: "2026-11-01" });

    expect(res.body).toMatchObject({ month: "2026-11-01", total: 50 });
    expect((res.body as GetCategoryBreakdownResponse).categories).toEqual([
      expect.objectContaining({ category_name: "Food & Drinks", total: 50, transaction_count: 2, share: 100 }),
    ]);
  });

  it("counts Fuel like any other expense and leaves savings out", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { amount: 60 });
    await addSaving(user, null, { amount: 300 });

    const res = await getBreakdown(user);

    expect(res.body).toMatchObject({ total: 60 });
    expect((res.body as GetCategoryBreakdownResponse).categories.map((c) => c.category_name)).toEqual(["Fuel"]);
  });

  it("gives no colour slot past the 8th category of a type", async () => {
    const user = await createUser();
    // 7 default expense categories, so these are the 8th and 9th.
    const eighth = await addCategory(user, { category_name: "Groceries" });
    const ninth = await addCategory(user, { category_name: "Pets" });
    await addTransaction(user, { category_id: eighth.id, amount: 20 });
    await addTransaction(user, { category_id: ninth.id, amount: 10 });

    const res = await getBreakdown(user);

    expect((res.body as GetCategoryBreakdownResponse).categories.map((c) => [c.category_name, c.color_slot])).toEqual([
      ["Groceries", 8],
      ["Pets", null],
    ]);
  });

  it("only includes the signed-in user's transactions", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    await addTransaction(owner, { amount: 10 });
    await addTransaction(other, { amount: 999 });

    const res = await getBreakdown(owner);

    expect(res.body).toMatchObject({ total: 10 });
    expect((res.body as GetCategoryBreakdownResponse).categories).toHaveLength(1);
  });

  it.each([
    ["SAVING", { type: "SAVING" }, "Type must be EXPENSE or INCOME"],
    ["a lowercase type", { type: "expense" }, "Type must be EXPENSE or INCOME"],
    ["an invalid month", { month: "soon" }, "Invalid month"],
  ])("returns 400 for %s", async (_case, query, message) => {
    const user = await createUser();

    const res = await getBreakdown(user, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
