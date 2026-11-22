import { describe, expect, it } from "vitest";
import request from "supertest";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { addSaving, addSavingAccount, app, authHeader, createUser, type TestUser } from "../helpers.js";

const VALUE_MESSAGE = "Value must be 0 to 9,999,999,999.99 with at most 2 decimals";

const postValuation = (user: TestUser, id: string | number, body: object) =>
  request(app).post(`/api/saving-accounts/${id}/valuations`).set(authHeader(user)).send(body);

describe("POST /api/saving-accounts/:id/valuations", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/saving-accounts/1/valuations").send({ valuation_date: "2026-11-01", value: 1 });

    expect(res.status).toBe(401);
  });

  it("returns the value and the account with its new numbers", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    await addSaving(user, account, { amount: 5000, transaction_date: "2026-10-01" });

    const res = await postValuation(user, account.id, { valuation_date: "2026-11-01", value: 5320.5 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      valuation: { id: expect.any(String), account_id: account.id, valuation_date: "2026-11-01", value: "5320.50" },
      account: {
        id: account.id,
        name: "ASNB",
        account_type: "INVESTMENT",
        archived: false,
        transaction_count: 1,
        contributed: 5000,
        current_value: 5320.5,
        gain: 320.5,
        gain_pct: 6.41,
        last_valued_at: "2026-11-01",
      },
    });
    const list = await request(app).get("/api/saving-accounts").set(authHeader(user));
    expect((list.body as SavingAccount[])[0]).toEqual(res.body.account);
  });

  it("accepts a value of 0 for an emptied account", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);

    const res = await postValuation(user, account.id, { valuation_date: "2026-11-01", value: 0 });

    expect(res.status).toBe(200);
    expect(res.body.valuation.value).toBe("0.00");
  });

  it("returns 404 for another user's account and saves nothing", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const account = await addSavingAccount(owner);

    const res = await postValuation(other, account.id, { valuation_date: "2026-11-01", value: 100 });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    const list = await request(app).get("/api/saving-accounts").set(authHeader(owner));
    expect((list.body as SavingAccount[])[0].last_valued_at).toBeNull();
  });

  it("returns 404 for an account that doesn't exist", async () => {
    const user = await createUser();

    const res = await postValuation(user, 999999, { valuation_date: "2026-11-01", value: 100 });

    expect(res.status).toBe(404);
  });

  it.each([
    ["a zero id", "0", { valuation_date: "2026-11-01", value: 1 }, "Invalid account id"],
    ["a missing date", "1", { value: 1 }, "Invalid date, use YYYY-MM-DD"],
    ["a date with a time", "1", { valuation_date: "2026-11-01T00:00:00Z", value: 1 }, "Invalid date, use YYYY-MM-DD"],
    ["a day that doesn't exist", "1", { valuation_date: "2026-02-30", value: 1 }, "Invalid date, use YYYY-MM-DD"],
    ["a future date", "1", { valuation_date: "2999-01-01", value: 1 }, "The date can't be in the future"],
    ["a missing value", "1", { valuation_date: "2026-11-01" }, VALUE_MESSAGE],
    ["a string value", "1", { valuation_date: "2026-11-01", value: "100" }, VALUE_MESSAGE],
    ["a negative value", "1", { valuation_date: "2026-11-01", value: -1 }, VALUE_MESSAGE],
    ["a value with 3 decimals", "1", { valuation_date: "2026-11-01", value: 1.005 }, VALUE_MESSAGE],
    ["a value too large", "1", { valuation_date: "2026-11-01", value: 10_000_000_000 }, VALUE_MESSAGE],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();

    const res = await postValuation(user, id, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
