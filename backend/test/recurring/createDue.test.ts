import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse, Transaction } from "@project/shared-types/transactions";
import type { AddRecurringDto, RecurringTransaction } from "@project/shared-types/recurring";
import { addSavingAccount, app, authHeader, createUser, type TestUser } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

// The scheduler (createDueTransactions) is called with fixed dates, the way the
// hourly job in src/jobs/recurringJob.ts calls it with today's date.

const add = (user: TestUser, dto: Partial<AddRecurringDto>, today: string) =>
  recurringService.addRecurring(
    user.id,
    {
      category_id: Number(user.expenseCategoryId),
      description: "Umobile",
      amount: 40,
      frequency: "MONTHLY",
      day_of_month: 5,
      month_of_year: null,
      start_month: "2026-01",
      end_month: null,
      saving_account_id: null,
      ...dto,
    },
    today
  );

const transactionsOf = async (user: TestUser): Promise<Transaction[]> => {
  const res = await request(app).get("/api/transactions/data").query({ limit: 100 }).set(authHeader(user));
  return (res.body as GetUserTransactionsResponse).rows;
};

const itemOf = async (user: TestUser, id: string) => {
  const res = await request(app).get("/api/recurring").set(authHeader(user));
  return (res.body as RecurringTransaction[]).find((r) => r.id === id);
};

const days = (rows: Transaction[]) => rows.map((t) => t.transaction_date.slice(0, 10)).sort();

describe("createDueTransactions (recurring scheduler)", () => {
  it("adds nothing before the due date", async () => {
    const user = await createUser();
    await add(user, {}, "2026-11-01");

    const created = await recurringService.createDueTransactions("2026-11-04");

    expect(created).toBe(0);
    expect(await transactionsOf(user)).toEqual([]);
  });

  it("adds the transaction on the due date, in the list shape and linked to the item", async () => {
    const user = await createUser();
    const item = await add(user, {}, "2026-11-01");

    const created = await recurringService.createDueTransactions("2026-11-05");

    expect(created).toBe(1);
    const rows = await transactionsOf(user);
    expect(rows).toEqual([
      {
        transaction_id: expect.any(String),
        category_id: user.expenseCategoryId,
        description: "Umobile",
        amount: "40.00",
        transaction_date: expect.stringMatching(/^2026-11-05/),
        category_name: "Food & Drinks",
        category_type: "EXPENSE",
        fuel: null,
        saving: null,
        maintenance: null,
        recurring_id: item.id,
      },
    ]);
    expect(await itemOf(user, item.id)).toMatchObject({ last_run_date: "2026-11-05", next_run_date: "2026-12-05" });
  });

  it("adds nothing more when it runs again (each date only once)", async () => {
    const user = await createUser();
    await add(user, {}, "2026-11-01");

    await recurringService.createDueTransactions("2026-11-05");
    const again = await recurringService.createDueTransactions("2026-11-05");
    const overlapping = await Promise.all([
      recurringService.createDueTransactions("2026-11-05"),
      recurringService.createDueTransactions("2026-11-05"),
    ]);

    expect(again).toBe(0);
    expect(overlapping).toEqual([0, 0]);
    expect(await transactionsOf(user)).toHaveLength(1);
  });

  it("catches up every missed date once, each with its own date", async () => {
    const user = await createUser();
    const item = await add(user, {}, "2026-08-01");

    const created = await recurringService.createDueTransactions("2026-11-22");

    expect(created).toBe(4);
    expect(days(await transactionsOf(user))).toEqual(["2026-08-05", "2026-09-05", "2026-10-05", "2026-11-05"]);
    expect(await itemOf(user, item.id)).toMatchObject({ next_run_date: "2026-12-05" });
  });

  it("puts the 31st on the last day of shorter months", async () => {
    const user = await createUser();
    await add(user, { day_of_month: 31 }, "2026-01-01");

    await recurringService.createDueTransactions("2026-05-01");

    expect(days(await transactionsOf(user))).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });

  it("adds a yearly item once a year, on 28 February outside leap years for 29 February", async () => {
    const user = await createUser();
    await add(user, { frequency: "YEARLY", day_of_month: 29, month_of_year: 2, start_month: "2028-01" }, "2028-01-01");

    await recurringService.createDueTransactions("2030-12-31");

    expect(days(await transactionsOf(user))).toEqual(["2028-02-29", "2029-02-28", "2030-02-28"]);
  });

  it("stops after the end date and marks the item as ended", async () => {
    const user = await createUser();
    const item = await add(user, { end_month: "2026-10" }, "2026-08-01");

    await recurringService.createDueTransactions("2026-12-31");

    expect(days(await transactionsOf(user))).toEqual(["2026-08-05", "2026-09-05", "2026-10-05"]);
    expect(await itemOf(user, item.id)).toMatchObject({ last_run_date: "2026-10-05", next_run_date: null });
  });

  it("skips not active items", async () => {
    const user = await createUser();
    const item = await add(user, {}, "2026-11-01");
    await recurringService.updateRecurring(user.id, { id: Number(item.id), active: false }, "2026-11-01");

    const created = await recurringService.createDueTransactions("2026-12-31");

    expect(created).toBe(0);
    expect(await transactionsOf(user)).toEqual([]);
  });

  it("links a Saving item's deposit to its account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await add(
      user,
      { category_id: Number(user.savingCategoryId), description: "ASNB", amount: 300, saving_account_id: Number(asnb.id) },
      "2026-11-01"
    );

    await recurringService.createDueTransactions("2026-11-05");

    const rows = await transactionsOf(user);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      category_type: "SAVING",
      amount: "300.00",
      saving: { account_id: asnb.id, account_name: "ASNB", is_withdrawal: false },
    });
  });

  it("uses the item's current amount and category after an edit", async () => {
    const user = await createUser();
    const item = await add(user, {}, "2026-11-01");
    await recurringService.updateRecurring(
      user.id,
      { id: Number(item.id), amount: 45, category_id: Number(user.incomeCategoryId) },
      "2026-11-01"
    );

    await recurringService.createDueTransactions("2026-11-05");

    expect(await transactionsOf(user)).toEqual([
      expect.objectContaining({ amount: "45.00", category_id: user.incomeCategoryId, category_type: "INCOME" }),
    ]);
  });

  it("adds each user's items to that user only", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    await add(owner, { description: "Mine" }, "2026-11-01");
    await add(other, { description: "Theirs" }, "2026-11-01");

    await recurringService.createDueTransactions("2026-11-05");

    expect((await transactionsOf(owner)).map((t) => t.description)).toEqual(["Mine"]);
    expect((await transactionsOf(other)).map((t) => t.description)).toEqual(["Theirs"]);
  });

  it("editing a transaction it added doesn't change the item", async () => {
    const user = await createUser();
    const item = await add(user, {}, "2026-11-01");
    await recurringService.createDueTransactions("2026-11-05");
    const [added] = await transactionsOf(user);

    await request(app)
      .put(`/api/transactions/data/${added.transaction_id}`)
      .set(authHeader(user))
      .send({ amount: 55 });

    expect(await itemOf(user, item.id)).toMatchObject({ amount: "40.00" });
    const [edited] = await transactionsOf(user);
    expect(edited).toMatchObject({ amount: "55.00", recurring_id: item.id });
  });
});
