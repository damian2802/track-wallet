import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse } from "@project/shared-types/transactions";
import { addRecurring, app, authHeader, createUser, runSchedulerOn, setToday } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

const deleteRecurring = (user: { token: string }, id: string | number) =>
  request(app).delete(`/api/recurring/${id}`).set(authHeader(user));

describe("DELETE /api/recurring/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/recurring/1");

    expect(res.status).toBe(401);
  });

  it("deletes the item and returns its id", async () => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const res = await deleteRecurring(user, saved.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ recurring_id: saved.id });
    const list = await request(app).get("/api/recurring").set(authHeader(user));
    expect(list.body).toEqual([]);
  });

  it("keeps the transactions it already added, no longer linked to it", async () => {
    const user = await createUser();
    setToday("2026-11-01");
    const saved = await recurringService.addRecurring(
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
    );
    await runSchedulerOn("2026-11-05");

    await deleteRecurring(user, saved.id);

    const list = await request(app).get("/api/transactions/data").set(authHeader(user));
    const rows = (list.body as GetUserTransactionsResponse).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ description: "Umobile", amount: "40.00", recurring_id: null });
  });

  it.each([
    ["a zero id", "0"],
    ["a text id", "abc"],
  ])("returns 400 for %s", async (_case, id) => {
    const user = await createUser();

    const res = await deleteRecurring(user, id);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid recurring item id" });
  });

  it("returns 404 and keeps the item when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const saved = await addRecurring(owner);

    const res = await deleteRecurring(other, saved.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Recurring item not found" });
    const list = await request(app).get("/api/recurring").set(authHeader(owner));
    expect(list.body).toEqual([saved]);
  });

  it("returns 404 for an item that doesn't exist", async () => {
    const user = await createUser();

    const res = await deleteRecurring(user, 999999);

    expect(res.status).toBe(404);
  });
});
