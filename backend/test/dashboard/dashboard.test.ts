import { describe, expect, it } from "vitest";
import request from "supertest";
import {
  addCategory,
  addSaving,
  addSavingAccount,
  addTransaction,
  addValuation,
  app,
  authHeader,
  createUser,
  type TestUser,
} from "../helpers.js";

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
    expect(res.body).toEqual({ total_income: 0, total_expense: 0, total_saving: 0, total_balance: 0, net_worth: 0 });
  });

  it("totals income and expenses across all time", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 1000, transaction_date: "2026-10-01" });
    await addTransaction(user, { amount: 200.5, transaction_date: "2026-10-15" });
    await addTransaction(user, { amount: 49.5, transaction_date: "2026-11-02" });

    const res = await getDashboard(user);

    expect(res.body).toEqual({ total_income: 1000, total_expense: 250, total_saving: 0, total_balance: 750, net_worth: 750 });
  });

  it("counts savings separately from expenses and takes them out of the balance", async () => {
    const user = await createUser();
    const investment = user.categories.find((c) => c.category_name === "Investment");
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 3000 });
    await addTransaction(user, { amount: 800 });
    await addTransaction(user, { category_id: user.savingCategoryId, amount: 500 });
    await addTransaction(user, { category_id: investment?.id, amount: 250.25 });

    const res = await getDashboard(user);

    expect(res.body).toEqual({
      total_income: 3000,
      total_expense: 800,
      total_saving: 750.25,
      total_balance: 1449.75,
      net_worth: 1449.75,
    });
  });

  it("counts a user-created SAVING category as savings", async () => {
    const user = await createUser();
    const emergency = await addCategory(user, { category_name: "Emergency fund", category_type: "SAVING" });
    await addTransaction(user, { category_id: emergency.id, amount: 100 });

    const res = await getDashboard(user);

    expect(res.body).toEqual({ total_income: 0, total_expense: 0, total_saving: 100, total_balance: -100, net_worth: -100 });
  });

  it("only counts the requested month when ?month is sent", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 1000, transaction_date: "2026-10-01" });
    await addTransaction(user, { amount: 200.5, transaction_date: "2026-10-31" });
    await addTransaction(user, { category_id: user.savingCategoryId, amount: 300, transaction_date: "2026-10-20" });
    await addTransaction(user, { amount: 49.5, transaction_date: "2026-11-01" });
    await addTransaction(user, { category_id: user.savingCategoryId, amount: 100, transaction_date: "2026-11-05" });

    const october = await getDashboard(user, { month: "2026-10-01" });
    const november = await getDashboard(user, { month: "2026-11-01" });

    expect(october.body).toEqual({ total_income: 1000, total_expense: 200.5, total_saving: 300, total_balance: 499.5, net_worth: 350 });
    expect(november.body).toEqual({ total_income: 0, total_expense: 49.5, total_saving: 100, total_balance: -149.5, net_worth: 350 });
  });

  it("does not count other users' transactions", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addTransaction(userA, { category_id: userA.incomeCategoryId, amount: 5000 });
    await addTransaction(userA, { category_id: userA.savingCategoryId, amount: 700 });
    await addTransaction(userB, { amount: 10 });

    const res = await getDashboard(userB);

    expect(res.body).toEqual({ total_income: 0, total_expense: 10, total_saving: 0, total_balance: -10, net_worth: -10 });
  });

  it("takes withdrawals off Saved without counting them as income", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 3000, transaction_date: "2026-10-01" });
    await addSaving(user, asnb, { amount: 1000, transaction_date: "2026-10-05" });
    await addSaving(user, asnb, { amount: 400, transaction_date: "2026-11-05", is_withdrawal: true });

    const allTime = await getDashboard(user);
    const november = await getDashboard(user, { month: "2026-11-01" });

    expect(allTime.body).toEqual({
      total_income: 3000,
      total_expense: 0,
      total_saving: 600,
      total_balance: 2400,
      net_worth: 3000,
    });
    // More came out than went in this month: Saved is negative and the balance goes up.
    expect(november.body).toEqual({
      total_income: 0,
      total_expense: 0,
      total_saving: -400,
      total_balance: 400,
      net_worth: 3000,
    });
  });

  it("adds the current value of active accounts to the all-time balance as net worth", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user, { name: "ASNB" });
    const old = await addSavingAccount(user, { name: "Old" });
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 5000, transaction_date: "2026-09-01" });
    await addTransaction(user, { amount: 1000, transaction_date: "2026-09-02" });
    await addSaving(user, asnb, { amount: 2000, transaction_date: "2026-09-03" });
    await addValuation(user, asnb, 2150, "2026-10-31");
    // Unlinked saving (like KWSP): out of the balance, in no account.
    await addSaving(user, null, { amount: 50, transaction_date: "2026-09-04" });
    await addSaving(user, old, { amount: 100, transaction_date: "2026-09-05" });
    await request(app).put(`/api/saving-accounts/${old.id}`).set(authHeader(user)).send({ archived: true });

    const res = await getDashboard(user, { month: "2026-10-01" });

    // balance 5000 - 1000 - 2150 = 1850; net worth 1850 + 2150 (ASNB; archived Old left out).
    expect(res.body).toEqual({ total_income: 0, total_expense: 0, total_saving: 0, total_balance: 0, net_worth: 4000 });
  });

  it("returns 400 for an invalid month", async () => {
    const user = await createUser();

    const res = await getDashboard(user, { month: "not-a-month" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid month" });
  });
});
