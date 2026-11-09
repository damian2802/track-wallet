import { describe, expect, it } from "vitest";
import request from "supertest";
import { addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const getDashboard = (user: TestUser, query: Record<string, string> = {}) =>
  request(app).get("/api/dashboard").set(authHeader(user)).query(query);

describe("GET /api/dashboard", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/dashboard");

    expect(res.status).toBe(401);
  });

  it("returns zeros for a user with no transactions", async () => {
    const user = await createUser();

    const res = await getDashboard(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total_income: 0, total_expense: 0, total_balance: 0 });
  });

  it("totals income and expenses across all time", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 1000, transaction_date: "2026-10-01" });
    await addTransaction(user, { amount: 200.5, transaction_date: "2026-10-15" });
    await addTransaction(user, { amount: 49.5, transaction_date: "2026-11-02" });

    const res = await getDashboard(user);

    expect(res.body).toEqual({ total_income: 1000, total_expense: 250, total_balance: 750 });
  });

  it("only counts the requested month when ?month is sent", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 1000, transaction_date: "2026-10-01" });
    await addTransaction(user, { amount: 200.5, transaction_date: "2026-10-31" });
    await addTransaction(user, { amount: 49.5, transaction_date: "2026-11-01" });

    const october = await getDashboard(user, { month: "2026-10-01" });
    const november = await getDashboard(user, { month: "2026-11-01" });

    expect(october.body).toEqual({ total_income: 1000, total_expense: 200.5, total_balance: 799.5 });
    expect(november.body).toEqual({ total_income: 0, total_expense: 49.5, total_balance: -49.5 });
  });

  it("does not count other users' transactions", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addTransaction(userA, { category_id: userA.incomeCategoryId, amount: 5000 });
    await addTransaction(userB, { amount: 10 });

    const res = await getDashboard(userB);

    expect(res.body).toEqual({ total_income: 0, total_expense: 10, total_balance: -10 });
  });

  it("returns 400 for an invalid month", async () => {
    const user = await createUser();

    const res = await getDashboard(user, { month: "not-a-month" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid month" });
  });
});
