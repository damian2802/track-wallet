import { describe, expect, it } from "vitest";
import request from "supertest";
import type { Category } from "@project/shared-types/categories";
import { addCategory, addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const getCategories = (user: TestUser) => request(app).get("/api/categories").set(authHeader(user));

describe("GET /api/categories", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/categories");

    expect(res.status).toBe(401);
  });

  it("gives a new user the default categories with their types, sorted by name", async () => {
    const user = await createUser();

    const res = await getCategories(user);

    expect(res.status).toBe(200);
    const summary = (res.body as Category[]).map((c) => [c.category_name, c.category_type, c.default_value, c.category_key]);
    expect(summary).toEqual([
      ["Car Maintenance", "EXPENSE", true, "MAINTENANCE"],
      ["Debt", "EXPENSE", true, null],
      ["Food & Drinks", "EXPENSE", true, null],
      ["Fuel", "EXPENSE", true, "FUEL"],
      ["Investment", "SAVING", true, null],
      ["Personal Care", "EXPENSE", true, null],
      ["Salary", "INCOME", true, null],
      ["Saving", "SAVING", true, null],
      ["Subscription", "EXPENSE", true, null],
      ["Travel & Transport", "EXPENSE", true, null],
    ]);
  });

  it("returns exactly the fields in Category, with the transaction count", async () => {
    const user = await createUser();
    await addTransaction(user);
    await addTransaction(user, { amount: 3 });

    const res = await getCategories(user);
    const food = (res.body as Category[]).find((c) => c.id === user.expenseCategoryId);
    const salary = (res.body as Category[]).find((c) => c.id === user.incomeCategoryId);

    expect(food).toEqual({
      id: user.expenseCategoryId,
      category_name: "Food & Drinks",
      category_type: "EXPENSE",
      default_value: true,
      category_key: null,
      transaction_count: 2,
      recurring_count: 0,
    });
    expect(salary?.transaction_count).toBe(0);
  });

  it("lists user-created categories as non-default", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Groceries" });

    const res = await getCategories(user);

    expect(res.body).toHaveLength(11);
    expect((res.body as Category[]).find((c) => c.id === created.id)).toEqual({
      id: created.id,
      category_name: "Groceries",
      category_type: "EXPENSE",
      default_value: false,
      category_key: null,
      transaction_count: 0,
      recurring_count: 0,
    });
  });

  it("only returns and counts the signed-in user's categories", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addCategory(userA, { category_name: "Only A" });
    await addTransaction(userA);

    const res = await getCategories(userB);
    const categories = res.body as Category[];

    expect(categories).toHaveLength(10);
    expect(categories.map((c) => c.category_name)).not.toContain("Only A");
    expect(categories.every((c) => c.transaction_count === 0)).toBe(true);
  });
});
