import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetAccountValuationsResponse } from "@project/shared-types/savingAccounts";
import { addSaving, addSavingAccount, addValuation, app, authHeader, createUser, type TestUser } from "../helpers.js";

const deleteValuation = (user: TestUser, accountId: string | number, valuationId: string | number) =>
  request(app).delete(`/api/saving-accounts/${accountId}/valuations/${valuationId}`).set(authHeader(user));

const listValues = async (user: TestUser, accountId: string) =>
  ((await request(app).get(`/api/saving-accounts/${accountId}/valuations`).set(authHeader(user))).body as GetAccountValuationsResponse).rows;

describe("DELETE /api/saving-accounts/:id/valuations/:valuationId", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/saving-accounts/1/valuations/1");

    expect(res.status).toBe(401);
  });

  it("deletes the value and returns the account with the previous value back in use", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    await addSaving(user, account, { amount: 1000, transaction_date: "2026-09-01" });
    await addValuation(user, account, 1100, "2026-10-01");
    const { valuation } = await addValuation(user, account, 1200, "2026-11-01");

    const res = await deleteValuation(user, account.id, valuation.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      valuation_id: valuation.id,
      account: {
        id: account.id,
        name: "ASNB",
        account_type: "INVESTMENT",
        archived: false,
        transaction_count: 1,
        contributed: 1000,
        current_value: 1100,
        gain: 100,
        gain_pct: 10,
        last_valued_at: "2026-10-01",
      },
    });
    expect((await listValues(user, account.id)).map((v) => v.value)).toEqual(["1100.00"]);
  });

  it("returns 404 for a value of another of the user's accounts", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user, { name: "ASNB" });
    const bsn = await addSavingAccount(user, { name: "BSN" });
    const { valuation } = await addValuation(user, asnb, 100);

    const res = await deleteValuation(user, bsn.id, valuation.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Value not found" });
    expect(await listValues(user, asnb.id)).toHaveLength(1);
  });

  it("returns 404 and keeps the value when the account belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const account = await addSavingAccount(owner);
    const { valuation } = await addValuation(owner, account, 100);

    const res = await deleteValuation(other, account.id, valuation.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    expect(await listValues(owner, account.id)).toHaveLength(1);
  });

  it("returns 404 for a value that doesn't exist", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);

    const res = await deleteValuation(user, account.id, 999999);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Value not found" });
  });

  it.each([
    ["a zero account id", "0", "1", "Invalid account id"],
    ["a non-numeric value id", "1", "abc", "Invalid value id"],
  ])("returns 400 for %s", async (_case, accountId, valuationId, message) => {
    const user = await createUser();

    const res = await deleteValuation(user, accountId, valuationId);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
