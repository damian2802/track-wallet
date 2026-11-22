import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse, Transaction } from "@project/shared-types/transactions";
import {
  addCategory,
  addFill,
  addSaving,
  addSavingAccount,
  addTransaction,
  addVehicle,
  app,
  authHeader,
  createUser,
  type TestUser,
} from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

const list = async (user: TestUser, query: Record<string, string | number> = {}) => {
  const res = await request(app).get("/api/transactions/data").set(authHeader(user)).query(query);
  return res;
};

const descriptions = (res: { body: unknown }) =>
  (res.body as GetUserTransactionsResponse).rows.map((t: Transaction) => t.description);

describe("GET /api/transactions/data filters", () => {
  it("returns the summary of everything on the first page", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 4000 });
    await addTransaction(user, { amount: 12.5 });
    await addTransaction(user, { amount: 7.5 });
    await addSaving(user, null, { amount: 300 });

    const res = await list(user);

    expect(res.status).toBe(200);
    expect((res.body as GetUserTransactionsResponse).summary).toEqual({ count: 4, income: 4000, expense: 20, saving: 300 });
  });

  it("q searches the description, case-insensitive, and ignores an empty search", async () => {
    const user = await createUser();
    await addTransaction(user, { description: "Grab to KLCC", transaction_date: "2026-11-02" });
    await addTransaction(user, { description: "GRAB food", transaction_date: "2026-11-01" });
    await addTransaction(user, { description: "Lunch" });

    expect(descriptions(await list(user, { q: "grab" }))).toEqual(["Grab to KLCC", "GRAB food"]);
    expect(descriptions(await list(user, { q: "  " }))).toHaveLength(3);
  });

  it("q matches % and _ literally", async () => {
    const user = await createUser();
    await addTransaction(user, { description: "50% off" });
    await addTransaction(user, { description: "500 off" });
    await addTransaction(user, { description: "a_b" });
    await addTransaction(user, { description: "axb" });

    expect(descriptions(await list(user, { q: "50%" }))).toEqual(["50% off"]);
    expect(descriptions(await list(user, { q: "a_b" }))).toEqual(["a_b"]);
  });

  it("type keeps one category type, with its summary", async () => {
    const user = await createUser();
    await addTransaction(user, { category_id: user.incomeCategoryId, amount: 4000, description: "Salary" });
    await addTransaction(user, { amount: 12.5, description: "Lunch" });

    const res = await list(user, { type: "INCOME" });

    expect(descriptions(res)).toEqual(["Salary"]);
    expect((res.body as GetUserTransactionsResponse).summary).toEqual({ count: 1, income: 4000, expense: 0, saving: 0 });
  });

  it("category_ids keeps any of the listed categories", async () => {
    const user = await createUser();
    const groceries = await addCategory(user, { category_name: "Groceries" });
    await addTransaction(user, { description: "Food", transaction_date: "2026-11-03" });
    await addTransaction(user, { category_id: groceries.id, description: "Tesco", transaction_date: "2026-11-02" });
    await addTransaction(user, { category_id: user.incomeCategoryId, description: "Salary", transaction_date: "2026-11-01" });

    const res = await list(user, { category_ids: `${user.expenseCategoryId},${groceries.id}` });

    expect(descriptions(res)).toEqual(["Food", "Tesco"]);
  });

  it("from and to include both days", async () => {
    const user = await createUser();
    for (const day of ["2026-10-31", "2026-11-01", "2026-11-30", "2026-12-01"]) {
      await addTransaction(user, { description: day, transaction_date: day });
    }

    expect(descriptions(await list(user, { from: "2026-11-01", to: "2026-11-30" }))).toEqual(["2026-11-30", "2026-11-01"]);
    expect(descriptions(await list(user, { from: "2026-11-30" }))).toEqual(["2026-12-01", "2026-11-30"]);
    expect(descriptions(await list(user, { to: "2026-10-31" }))).toEqual(["2026-10-31"]);
  });

  it("min_amount and max_amount include their limits", async () => {
    const user = await createUser();
    for (const amount of [9.99, 10, 50, 50.01]) {
      await addTransaction(user, { description: String(amount), amount });
    }

    const res = await list(user, { min_amount: "10", max_amount: "50" });

    expect(descriptions(res).sort()).toEqual(["10", "50"]);
  });

  it("recurring keeps only transactions added by a recurring item, or only typed-in ones", async () => {
    const user = await createUser();
    await addTransaction(user, { description: "Typed in", transaction_date: "2026-11-01" });
    await recurringService.addRecurring(
      user.id,
      {
        category_id: Number(user.expenseCategoryId),
        description: "Umobile",
        amount: 40,
        frequency: "MONTHLY",
        day_of_month: 5,
        month_of_year: null,
        start_month: "2026-11",
        end_month: null,
        saving_account_id: null,
      },
      "2026-11-01"
    );
    await recurringService.createDueTransactions("2026-11-05");

    expect(descriptions(await list(user, { recurring: "true" }))).toEqual(["Umobile"]);
    expect(descriptions(await list(user, { recurring: "false" }))).toEqual(["Typed in"]);
  });

  it("vehicle_id keeps that car's fuel fills", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const myvi = await addVehicle(user, { name: "Myvi" });
    await addFill(user, axia, { description: "Axia fill", transaction_date: "2026-11-01" });
    await addFill(user, myvi, { description: "Myvi fill", transaction_date: "2026-11-02" });
    await addTransaction(user, { description: "Lunch" });

    expect(descriptions(await list(user, { vehicle_id: axia.id }))).toEqual(["Axia fill"]);
  });

  it("saving_account_id still works together with other filters", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await addSaving(user, asnb, { amount: 300, description: "ASNB Nov", transaction_date: "2026-11-01" });
    await addSaving(user, asnb, { amount: 200, description: "ASNB Oct", transaction_date: "2026-10-01" });

    const res = await list(user, { saving_account_id: asnb.id, from: "2026-11-01" });

    expect(descriptions(res)).toEqual(["ASNB Nov"]);
    expect((res.body as GetUserTransactionsResponse).summary).toMatchObject({ count: 1, saving: 300 });
  });

  it("combines filters with AND, and pages through the matches once with a full summary", async () => {
    const user = await createUser();
    for (let day = 1; day <= 5; day++) {
      await addTransaction(user, { description: `Grab ${day}`, amount: 10, transaction_date: `2026-11-0${day}` });
    }
    await addTransaction(user, { description: "Grab in October", amount: 10, transaction_date: "2026-10-15" });
    await addTransaction(user, { description: "Lunch", amount: 10, transaction_date: "2026-11-03" });
    const filters = { q: "grab", from: "2026-11-01", to: "2026-11-30", limit: 2 };

    const first = await list(user, filters);
    const seen = [...descriptions(first)];
    let cursor = (first.body as GetUserTransactionsResponse).nextCursor;
    while (cursor) {
      const next = await list(user, { ...filters, ...cursor });
      expect((next.body as GetUserTransactionsResponse).summary).toBeNull();
      seen.push(...descriptions(next));
      cursor = (next.body as GetUserTransactionsResponse).nextCursor;
    }

    expect((first.body as GetUserTransactionsResponse).summary).toEqual({ count: 5, income: 0, expense: 50, saving: 0 });
    expect(seen).toEqual(["Grab 5", "Grab 4", "Grab 3", "Grab 2", "Grab 1"]);
  });

  it("only filters the signed-in user's transactions", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    await addTransaction(owner, { description: "Mine" });
    await addTransaction(other, { description: "Theirs" });

    const res = await list(owner, { category_ids: `${owner.expenseCategoryId},${other.expenseCategoryId}` });

    expect(descriptions(res)).toEqual(["Mine"]);
    expect((res.body as GetUserTransactionsResponse).summary).toMatchObject({ count: 1 });
  });

  it("returns 404 for another user's car", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirs = await addVehicle(other);

    const res = await list(owner, { vehicle_id: theirs.id });

    expect(res.status).toBe(404);
  });

  it.each([
    ["a too long search", { q: "x".repeat(101) }, "Search must be at most 100 characters"],
    ["an unknown type", { type: "TRANSFER" }, "Type must be INCOME, EXPENSE or SAVING"],
    ["a text category id", { category_ids: "abc" }, "category_ids must be a comma-separated list of category ids"],
    ["an empty category id", { category_ids: "1,,2" }, "category_ids must be a comma-separated list of category ids"],
    ["an invalid from", { from: "2026-02-30" }, "from must be a date (YYYY-MM-DD)"],
    ["an invalid to", { to: "yesterday" }, "to must be a date (YYYY-MM-DD)"],
    ["to before from", { from: "2026-11-02", to: "2026-11-01" }, "to can't be before from"],
    ["a negative min_amount", { min_amount: "-1" }, "min_amount must be 0 or more with at most 2 decimals"],
    ["a text max_amount", { max_amount: "lots" }, "max_amount must be 0 or more with at most 2 decimals"],
    ["max below min", { min_amount: "50", max_amount: "10" }, "max_amount can't be below min_amount"],
    ["a recurring that isn't true/false", { recurring: "yes" }, "recurring must be true or false"],
    ["a zero vehicle_id", { vehicle_id: "0" }, "Invalid vehicle_id"],
  ])("returns 400 for %s", async (_case, query, message) => {
    const user = await createUser();

    const res = await list(user, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
