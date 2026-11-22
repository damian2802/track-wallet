import { describe, expect, it } from "vitest";
import request from "supertest";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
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

const listAccounts = async (user: TestUser) => {
  const res = await request(app).get("/api/saving-accounts").set(authHeader(user));
  return res.body as SavingAccount[];
};

describe("GET /api/saving-accounts", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/saving-accounts");

    expect(res.status).toBe(401);
  });

  it("returns an empty list for a new user", async () => {
    const user = await createUser();

    const res = await request(app).get("/api/saving-accounts").set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("lists accounts by name with archived ones last", async () => {
    const user = await createUser();
    const moomoo = await addSavingAccount(user, { name: "Moomoo" });
    const asnb = await addSavingAccount(user, { name: "asnb" });
    const bsn = await addSavingAccount(user, { name: "BSN", account_type: "SAVINGS" });
    await request(app).put(`/api/saving-accounts/${asnb.id}`).set(authHeader(user)).send({ archived: true });

    const accounts = await listAccounts(user);

    expect(accounts.map((a) => a.id)).toEqual([bsn.id, moomoo.id, asnb.id]);
  });

  it("counts deposits minus withdrawals as contributed, with value = contributed before any valuation", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await addSaving(user, asnb, { amount: 300 });
    await addSaving(user, asnb, { amount: 500.5 });
    await addSaving(user, asnb, { amount: 100, is_withdrawal: true });

    const [account] = await listAccounts(user);

    expect(account).toEqual({
      id: asnb.id,
      name: "ASNB",
      account_type: "INVESTMENT",
      archived: false,
      transaction_count: 3,
      contributed: 700.5,
      current_value: 700.5,
      gain: 0,
      gain_pct: 0,
      last_valued_at: null,
    });
  });

  it("uses the latest valuation plus what moved after it as the current value", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await addSaving(user, asnb, { amount: 1000, transaction_date: "2026-09-01" });
    await addValuation(user, asnb, 900, "2026-09-15");
    await addValuation(user, asnb, 1050, "2026-10-01");
    // Same day as the valuation: already in that value.
    await addSaving(user, asnb, { amount: 200, transaction_date: "2026-10-01" });
    await addSaving(user, asnb, { amount: 300, transaction_date: "2026-10-09" });
    await addSaving(user, asnb, { amount: 50, transaction_date: "2026-10-20", is_withdrawal: true });

    const [account] = await listAccounts(user);

    // contributed 1000 + 200 + 300 - 50 = 1450; value 1050 + 300 - 50 = 1300.
    expect(account).toMatchObject({
      contributed: 1450,
      current_value: 1300,
      gain: -150,
      gain_pct: -10.34,
      last_valued_at: "2026-10-01",
    });
  });

  it("hides gain_pct when nothing is contributed", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    await addValuation(user, asnb, 20, "2026-10-01");

    const [account] = await listAccounts(user);

    expect(account).toMatchObject({ contributed: 0, current_value: 20, gain: 20, gain_pct: null });
  });

  it("ignores links of a category whose type was changed away from SAVING", async () => {
    const user = await createUser();
    const asnb = await addSavingAccount(user);
    const fund = await addCategory(user, { category_name: "Fund", category_type: "SAVING" });
    await addSaving(user, asnb, { amount: 300, category_id: fund.id });
    await addSaving(user, asnb, { amount: 100 });
    await request(app).put(`/api/categories/${fund.id}`).set(authHeader(user)).send({ category_type: "EXPENSE" });

    const [account] = await listAccounts(user);

    expect(account).toMatchObject({ transaction_count: 1, contributed: 100 });
  });

  it("only lists the user's own accounts and transactions", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const asnb = await addSavingAccount(owner);
    await addSaving(owner, asnb, { amount: 300 });
    await addTransaction(other, { category_id: other.savingCategoryId, amount: 999 });

    expect(await listAccounts(other)).toEqual([]);
    expect((await listAccounts(owner))[0]).toMatchObject({ transaction_count: 1, contributed: 300 });
  });
});
