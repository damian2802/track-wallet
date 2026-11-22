import { describe, expect, it } from "vitest";
import request from "supertest";
import type {
  AccountValuation,
  GetAccountValuationsResponse,
  SavingAccount,
} from "@project/shared-types/savingAccounts";
import { addSavingAccount, addValuation, app, authHeader, createUser, type TestUser } from "../helpers.js";

const getPage = (user: TestUser, account: SavingAccount | { id: string }, query: Record<string, string | number> = {}) =>
  request(app).get(`/api/saving-accounts/${account.id}/valuations`).set(authHeader(user)).query(query);

describe("GET /api/saving-accounts/:id/valuations", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/saving-accounts/1/valuations");

    expect(res.status).toBe(401);
  });

  it("returns an empty first page for an account with no values", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);

    const res = await getPage(user, account);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ rows: [], nextCursor: null });
  });

  it("lists values newest first, the newest id first on the same day", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    const sept = (await addValuation(user, account, 900, "2026-09-15")).valuation;
    const octFirst = (await addValuation(user, account, 1000, "2026-10-01")).valuation;
    const octFixed = (await addValuation(user, account, 1010.1, "2026-10-01")).valuation;

    const res = await getPage(user, account);

    expect(res.body).toEqual({
      rows: [
        { id: octFixed.id, account_id: account.id, valuation_date: "2026-10-01", value: "1010.10" },
        { id: octFirst.id, account_id: account.id, valuation_date: "2026-10-01", value: "1000.00" },
        { id: sept.id, account_id: account.id, valuation_date: "2026-09-15", value: "900.00" },
      ],
      nextCursor: null,
    });
  });

  it("pages through every value exactly once with nextCursor", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    const days = ["2026-06-01", "2026-07-01", "2026-07-01", "2026-08-01", "2026-09-01"];
    for (const [i, day] of days.entries()) await addValuation(user, account, 100 + i, day);

    const seen: AccountValuation[] = [];
    let query: Record<string, string | number> = { limit: 2 };
    for (;;) {
      const body = (await getPage(user, account, query)).body as GetAccountValuationsResponse;
      seen.push(...body.rows);
      if (!body.nextCursor) break;
      query = { limit: 2, ...body.nextCursor };
    }

    expect(seen.map((v) => v.value)).toEqual(["104.00", "103.00", "102.00", "101.00", "100.00"]);
  });

  it("returns nextCursor null when the last page is exactly full", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user);
    await addValuation(user, account, 1, "2026-10-01");
    await addValuation(user, account, 2, "2026-10-02");

    const first = (await getPage(user, account, { limit: 1 })).body as GetAccountValuationsResponse;
    const second = (await getPage(user, account, { limit: 1, ...first.nextCursor })).body as GetAccountValuationsResponse;

    expect(first.nextCursor).toEqual({ last_id: first.rows[0].id, last_valuation_date: "2026-10-02" });
    expect(second).toEqual({ rows: [expect.objectContaining({ value: "1.00" })], nextCursor: null });
  });

  it("returns 404 for another user's account", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const account = await addSavingAccount(owner);
    await addValuation(owner, account, 100);

    const res = await getPage(other, account);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
  });

  it.each([
    ["a zero account id", "0", {}, "Invalid account id"],
    ["a zero limit", "1", { limit: 0 }, "Invalid limit"],
    ["a non-numeric limit", "1", { limit: "ten" }, "Invalid limit"],
    ["last_id alone", "1", { last_id: 3 }, "last_id and last_valuation_date must be sent together"],
    ["last_valuation_date alone", "1", { last_valuation_date: "2026-10-01" }, "last_id and last_valuation_date must be sent together"],
    ["a negative last_id", "1", { last_id: -1, last_valuation_date: "2026-10-01" }, "Invalid last_id"],
    ["an invalid last_valuation_date", "1", { last_id: 1, last_valuation_date: "October" }, "Invalid last_valuation_date"],
  ])("returns 400 for %s", async (_case, id, query, message) => {
    const user = await createUser();

    const res = await getPage(user, { id }, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
