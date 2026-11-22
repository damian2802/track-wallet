import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse } from "@project/shared-types/transactions";
import { addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const getPage = (user: TestUser, query: Record<string, string | number> = {}) =>
  request(app).get("/api/transactions/data").set(authHeader(user)).query(query);

describe("GET /api/transactions/data", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/transactions/data");

    expect(res.status).toBe(401);
  });

  it("returns an empty first page with no next cursor for a new user", async () => {
    const user = await createUser();

    const res = await getPage(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ rows: [], nextCursor: null, summary: { count: 0, income: 0, expense: 0, saving: 0 } });
  });

  it("returns newest first, breaking date ties by newest id", async () => {
    const user = await createUser();
    const older = await addTransaction(user, { transaction_date: "2026-10-01", description: "older" });
    const sameDayFirst = await addTransaction(user, { transaction_date: "2026-11-01", description: "first" });
    const sameDaySecond = await addTransaction(user, { transaction_date: "2026-11-01", description: "second" });

    const res = await getPage(user);
    const ids = res.body.rows.map((t: { transaction_id: string }) => t.transaction_id);

    expect(ids).toEqual([sameDaySecond.transaction_id, sameDayFirst.transaction_id, older.transaction_id]);
  });

  it("only returns the signed-in user's transactions", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addTransaction(userA, { description: "A's lunch" });
    const mine = await addTransaction(userB, { description: "B's lunch" });

    const res = await getPage(userB);

    expect(res.body.rows).toHaveLength(1);
    expect(res.body.rows[0].transaction_id).toBe(mine.transaction_id);
  });

  it("pages through every row exactly once using nextCursor", async () => {
    const user = await createUser();
    const created = [];
    for (let day = 1; day <= 5; day++) {
      created.push(await addTransaction(user, { transaction_date: `2026-11-0${day}` }));
    }

    const seen: string[] = [];
    let cursor: GetUserTransactionsResponse["nextCursor"] = null;
    const pageSizes: number[] = [];

    do {
      const query: Record<string, string | number> = { limit: 2 };
      if (cursor) {
        query.last_id = cursor.last_id;
        query.last_transaction_date = cursor.last_transaction_date;
      }
      const res = await getPage(user, query);
      expect(res.status).toBe(200);

      const body = res.body as GetUserTransactionsResponse;
      pageSizes.push(body.rows.length);
      seen.push(...body.rows.map((t) => t.transaction_id));
      cursor = body.nextCursor;
    } while (cursor);

    expect(pageSizes).toEqual([2, 2, 1]);
    expect(seen).toEqual(created.map((t) => t.transaction_id).reverse());
  });

  it("returns a null nextCursor when the last page is exactly full", async () => {
    const user = await createUser();
    await addTransaction(user);
    await addTransaction(user);

    const res = await getPage(user, { limit: 2 });

    expect(res.body.rows).toHaveLength(2);
    expect(res.body.nextCursor).toBeNull();
  });

  it.each([
    [{ limit: 0 }, "Invalid limit"],
    [{ limit: -1 }, "Invalid limit"],
    [{ limit: "abc" }, "Invalid limit"],
    [{ last_id: 5 }, "last_id and last_transaction_date must be sent together"],
    [{ last_transaction_date: "2026-11-01" }, "last_id and last_transaction_date must be sent together"],
    [{ last_id: "abc", last_transaction_date: "2026-11-01" }, "Invalid last_id"],
    [{ last_id: 5, last_transaction_date: "not-a-date" }, "Invalid last_transaction_date"],
  ])("returns 400 for query %o", async (query, message) => {
    const user = await createUser();

    const res = await getPage(user, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
