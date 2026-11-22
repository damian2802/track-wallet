import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse, Transaction } from "@project/shared-types/transactions";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import {
  addSaving,
  addSavingAccount,
  addTransaction,
  app,
  authHeader,
  createUser,
  type TestUser,
} from "../helpers.js";

const postTransaction = (user: TestUser, body: object) =>
  request(app).post("/api/transactions/data").set(authHeader(user)).send(body);

const putTransaction = (user: TestUser, id: string, body: object) =>
  request(app).put(`/api/transactions/data/${id}`).set(authHeader(user)).send(body);

const listTransactions = async (user: TestUser, query: Record<string, string | number> = {}) =>
  ((await request(app).get("/api/transactions/data").set(authHeader(user)).query(query)).body as GetUserTransactionsResponse).rows;

const savingBody = (user: TestUser, saving: object | undefined) => ({
  category_id: user.savingCategoryId,
  description: "ASNB",
  amount: 300,
  transaction_date: "2026-11-09",
  saving,
});

const archive = (user: TestUser, account: SavingAccount) =>
  request(app).put(`/api/saving-accounts/${account.id}`).set(authHeader(user)).send({ archived: true });

describe("POST /api/transactions/data with saving", () => {
  it("saves a deposit linked to the account, in the same shape as the list", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);

    const res = await postTransaction(user, savingBody(user, { account_id: Number(asnb.id), is_withdrawal: false }));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: expect.any(String),
      category_id: user.savingCategoryId,
      description: "ASNB",
      amount: "300.00",
      transaction_date: expect.stringMatching(/^2026-11-09/),
      category_name: "Saving",
      category_type: "SAVING",
      fuel: null,
      saving: { account_id: asnb.id, account_name: "ASNB", is_withdrawal: false },
      maintenance: null,
      recurring_id: null,
    });
    expect(await listTransactions(user)).toEqual([res.body]);
  });

  it("saves a withdrawal", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);

    const res = await postTransaction(user, savingBody(user, { account_id: Number(asnb.id), is_withdrawal: true }));

    expect(res.status).toBe(200);
    expect(res.body.saving).toEqual({ account_id: asnb.id, account_name: "ASNB", is_withdrawal: true });
  });

  it("saves an unlinked deposit when saving is left out", async () => {
    const user = await createUser();

    const res = await postTransaction(user, savingBody(user, undefined));

    expect(res.status).toBe(200);
    expect(res.body.saving).toEqual({ account_id: null, account_name: null, is_withdrawal: false });
  });

  it("saves an unlinked deposit with account_id null", async () => {
    const user = await createUser();

    const res = await postTransaction(user, savingBody(user, { account_id: null, is_withdrawal: false }));

    expect(res.status).toBe(200);
    expect(res.body.saving).toEqual({ account_id: null, account_name: null, is_withdrawal: false });
  });

  it("returns 400 for saving details on a non-Saving category", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);

    const res = await postTransaction(user, {
      ...savingBody(user, { account_id: Number(asnb.id), is_withdrawal: false }),
      category_id: user.incomeCategoryId,
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Account details are only for Saving categories" });
    expect(await listTransactions(user)).toEqual([]);
  });

  it("returns 422 for an archived account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await archive(user, asnb);

    const res = await postTransaction(user, savingBody(user, { account_id: Number(asnb.id), is_withdrawal: false }));

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "This account is archived" });
  });

  it("returns 404 for another user's account and saves nothing", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const asnb = await addSavingAccount(owner);

    const res = await postTransaction(other, savingBody(other, { account_id: Number(asnb.id), is_withdrawal: false }));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    expect(await listTransactions(other)).toEqual([]);
  });

  it.each([
    ["a non-object saving", "yes", "Invalid account details"],
    ["an array saving", [], "Invalid account details"],
    ["a string account id", { account_id: "1", is_withdrawal: false }, "Invalid account"],
    ["a zero account id", { account_id: 0, is_withdrawal: false }, "Invalid account"],
    ["a missing account id", { is_withdrawal: false }, "Invalid account"],
    ["a missing is_withdrawal", { account_id: 1 }, "is_withdrawal must be true or false"],
    ["a withdrawal with no account", { account_id: null, is_withdrawal: true }, "Pick the account the money came out of"],
  ])("returns 400 for %s", async (_case, saving, message) => {
    const user = await createUser();

    const res = await postTransaction(user, savingBody(user, saving));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});

describe("PUT /api/transactions/data/:id with saving", () => {
  it("changes the account and direction", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user, { name: "ASNB" });
    const bsn = await addSavingAccount(user, { name: "BSN" });
    const saved = await addSaving(user, asnb);

    const res = await putTransaction(user, saved.transaction_id, {
      saving: { account_id: Number(bsn.id), is_withdrawal: true },
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...saved, saving: { account_id: bsn.id, account_name: "BSN", is_withdrawal: true } });
    expect(await listTransactions(user)).toEqual([res.body]);
  });

  it("links an old unlinked saving to an account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const old = await addTransaction(user, { category_id: user.savingCategoryId, amount: 300 });

    const res = await putTransaction(user, old.transaction_id, { saving: { account_id: Number(asnb.id), is_withdrawal: false } });

    expect(res.status).toBe(200);
    expect(res.body.saving).toEqual({ account_id: asnb.id, account_name: "ASNB", is_withdrawal: false });
  });

  it("keeps the link when saving is left out", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const saved = await addSaving(user, asnb, { is_withdrawal: true });

    const res = await putTransaction(user, saved.transaction_id, { amount: 450 });

    expect(res.body).toMatchObject({ amount: "450.00", saving: { account_id: asnb.id, is_withdrawal: true } });
  });

  it("clears the link when moved to a non-Saving category", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const saved = await addSaving(user, asnb, { is_withdrawal: true });

    const res = await putTransaction(user, saved.transaction_id, { category_id: user.expenseCategoryId });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ category_type: "EXPENSE", saving: null });
    // Moving it back shows the link was really cleared, not just hidden.
    const back = await putTransaction(user, saved.transaction_id, { category_id: user.savingCategoryId });
    expect(back.body.saving).toEqual({ account_id: null, account_name: null, is_withdrawal: false });
    expect((await request(app).get("/api/saving-accounts").set(authHeader(user))).body[0].transaction_count).toBe(0);
  });

  it("allows editing a saving that is already linked to an archived account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const saved = await addSaving(user, asnb);
    await archive(user, asnb);

    const res = await putTransaction(user, saved.transaction_id, {
      amount: 310,
      saving: { account_id: Number(asnb.id), is_withdrawal: false },
    });

    expect(res.status).toBe(200);
  });

  it("returns 422 when moving a saving to an archived account", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user, { name: "ASNB" });
    const old = await addSavingAccount(user, { name: "Old" });
    await archive(user, old);
    const saved = await addSaving(user, asnb);

    const res = await putTransaction(user, saved.transaction_id, { saving: { account_id: Number(old.id), is_withdrawal: false } });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "This account is archived" });
  });

  it("returns 400 for saving details on a non-Saving transaction", async () => {
    const user = await createUser();
    const lunch = await addTransaction(user);

    const res = await putTransaction(user, lunch.transaction_id, { saving: { account_id: null, is_withdrawal: false } });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Account details are only for Saving categories" });
  });

  it("returns 400 for a withdrawal with no account", async () => {
    const user = await createUser();
    const saved = await addSaving(user, null);

    const res = await putTransaction(user, saved.transaction_id, { saving: { account_id: null, is_withdrawal: true } });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Pick the account the money came out of" });
  });

  it("returns 404 for another user's account and leaves the link alone", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirs = await addSavingAccount(other);
    const mine = await addSavingAccount(owner);
    const saved = await addSaving(owner, mine);

    const res = await putTransaction(owner, saved.transaction_id, { saving: { account_id: Number(theirs.id), is_withdrawal: false } });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    expect((await listTransactions(owner))[0].saving).toEqual(saved.saving);
  });
});

describe("GET /api/transactions/data?saving_account_id", () => {
  it("only lists the account's deposits and withdrawals, newest first", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user, { name: "ASNB" });
    const bsn = await addSavingAccount(user, { name: "BSN" });
    const first = await addSaving(user, asnb, { transaction_date: "2026-10-01" });
    await addSaving(user, bsn, { transaction_date: "2026-10-02" });
    await addSaving(user, null, { transaction_date: "2026-10-03" });
    await addTransaction(user, { transaction_date: "2026-10-04" });
    const out = await addSaving(user, asnb, { transaction_date: "2026-10-05", is_withdrawal: true });

    const rows = await listTransactions(user, { saving_account_id: asnb.id });

    expect(rows).toEqual([out, first]);
  });

  it("pages through the account's transactions with the same cursor", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const saved: Transaction[] = [];
    for (const day of ["2026-10-01", "2026-10-02", "2026-10-03"]) saved.push(await addSaving(user, asnb, { transaction_date: day }));
    await addSaving(user, null, { transaction_date: "2026-10-02" });

    const first = (await request(app).get("/api/transactions/data").set(authHeader(user))
      .query({ saving_account_id: asnb.id, limit: 2 })).body as GetUserTransactionsResponse;
    const second = (await request(app).get("/api/transactions/data").set(authHeader(user))
      .query({ saving_account_id: asnb.id, limit: 2, ...first.nextCursor })).body as GetUserTransactionsResponse;

    expect(first.rows).toEqual([saved[2], saved[1]]);
    // Later pages carry no summary (it comes with the first page).
    expect(second).toEqual({ rows: [saved[0]], nextCursor: null, summary: null });
  });

  it("returns 404 for another user's account", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const asnb = await addSavingAccount(owner);
    await addSaving(owner, asnb);

    const res = await request(app).get("/api/transactions/data").set(authHeader(other)).query({ saving_account_id: asnb.id });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
  });

  it.each([["0"], ["abc"]])("returns 400 for saving_account_id %s", async (value) => {
    const user = await createUser();

    const res = await request(app).get("/api/transactions/data").set(authHeader(user)).query({ saving_account_id: value });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid saving_account_id" });
  });
});
