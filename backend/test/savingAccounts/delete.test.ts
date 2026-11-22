import { describe, expect, it } from "vitest";
import request from "supertest";
import type { AccountValuation, SavingAccount } from "@project/shared-types/savingAccounts";
import {
  addCategory,
  addSaving,
  addSavingAccount,
  addValuation,
  app,
  authHeader,
  createUser,
  type TestUser,
} from "../helpers.js";

const deleteAccount = (user: TestUser, id: string | number) =>
  request(app).delete(`/api/saving-accounts/${id}`).set(authHeader(user));

const listAccounts = async (user: TestUser) =>
  (await request(app).get("/api/saving-accounts").set(authHeader(user))).body as SavingAccount[];

describe("DELETE /api/saving-accounts/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/saving-accounts/1");

    expect(res.status).toBe(401);
  });

  it("deletes an account with no transactions, with its values", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    await addValuation(user, account, 100);

    const res = await deleteAccount(user, account.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ account_id: account.id });
    expect(await listAccounts(user)).toEqual([]);

    // The values can't be read through the API once the account is gone.
    const values = await request(app).get(`/api/saving-accounts/${account.id}/valuations`).set(authHeader(user));
    expect(values.status).toBe(404);
    expect((values.body as { rows?: AccountValuation[] }).rows).toBeUndefined();
  });

  it.each([
    [1, "This account has 1 transaction. Archive it instead"],
    [2, "This account has 2 transactions. Archive it instead"],
  ])("returns 409 for an account with %i transaction(s)", async (count, message) => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    for (let i = 0; i < count; i++) await addSaving(user, account);

    const res = await deleteAccount(user, account.id);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message });
    expect(await listAccounts(user)).toHaveLength(1);
  });

  it("deletes an account whose only links are in a category no longer of type SAVING, and unlinks them", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    const fund = await addCategory(user, { category_name: "Fund", category_type: "SAVING" });
    const saved = await addSaving(user, account, { category_id: fund.id });
    await request(app).put(`/api/categories/${fund.id}`).set(authHeader(user)).send({ category_type: "EXPENSE" });

    const res = await deleteAccount(user, account.id);

    expect(res.status).toBe(200);
    // Switching the category back to SAVING shows the transaction as unlinked.
    await request(app).put(`/api/categories/${fund.id}`).set(authHeader(user)).send({ category_type: "SAVING" });
    const list = await request(app).get("/api/transactions/data").set(authHeader(user));
    expect(list.body.rows[0]).toMatchObject({
      transaction_id: saved.transaction_id,
      saving: { account_id: null, account_name: null, is_withdrawal: false },
    });
  });

  it("returns 404 and keeps the account when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const account = await addSavingAccount(owner);

    const res = await deleteAccount(other, account.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    expect(await listAccounts(owner)).toHaveLength(1);
  });

  it("returns 404 for an account that doesn't exist", async () => {
    const user = await createUser();

    const res = await deleteAccount(user, 999999);

    expect(res.status).toBe(404);
  });

  it.each([
    ["a zero id", "0"],
    ["a non-numeric id", "abc"],
  ])("returns 400 for %s", async (_case, id) => {
    const user = await createUser();

    const res = await deleteAccount(user, id);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid account id" });
  });
});
