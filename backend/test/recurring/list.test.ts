import { describe, expect, it } from "vitest";
import request from "supertest";
import type { RecurringTransaction } from "@project/shared-types/recurring";
import { addRecurring, app, authHeader, createUser, setToday } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

const getList = (user: { token: string }) => request(app).get("/api/recurring").set(authHeader(user));

describe("GET /api/recurring", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/recurring");

    expect(res.status).toBe(401);
  });

  it("returns an empty list for a new user", async () => {
    const user = await createUser();

    const res = await getList(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("lists active items by next date, then not active ones, then ended ones", async () => {
    const user = await createUser();
    const later = await addRecurring(user, { description: "Later", day_of_month: 1, start_month: "2099-03" });
    const sooner = await addRecurring(user, { description: "Sooner", day_of_month: 1, start_month: "2099-02" });
    const off = await addRecurring(user, { description: "Off", day_of_month: 1, start_month: "2099-01" });
    await request(app).put(`/api/recurring/${off.id}`).set(authHeader(user)).send({ active: false });
    // Created through the service with a fixed "today" after its end date, so it's ended.
    setToday("2026-11-22");
    await recurringService.addRecurring(
      user.id,
      {
        category_id: Number(user.expenseCategoryId),
        description: "Ended",
        amount: 40,
        frequency: "MONTHLY",
        day_of_month: 5,
        month_of_year: null,
        start_month: "2026-01",
        end_month: "2026-11",
        saving_account_id: null,
      },
    );

    const res = await getList(user);

    expect(res.status).toBe(200);
    expect((res.body as RecurringTransaction[]).map((r) => r.description)).toEqual(["Sooner", "Later", "Off", "Ended"]);
    expect((res.body as RecurringTransaction[])[0]).toEqual(sooner);
    expect((res.body as RecurringTransaction[])[1]).toEqual(later);
  });

  it("only lists the signed-in user's items", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const mine = await addRecurring(owner);
    await addRecurring(other, { description: "Theirs" });

    const res = await getList(owner);

    expect(res.body).toEqual([mine]);
  });
});
