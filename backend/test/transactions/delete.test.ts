import { describe, expect, it } from "vitest";
import request from "supertest";
import { addTransaction, app, authHeader, createUser } from "../helpers.js";

describe("DELETE /api/transactions/data/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/transactions/data/1");

    expect(res.status).toBe(401);
  });

  it("returns the deleted id and removes the row", async () => {
    const user = await createUser();
    const saved = await addTransaction(user);

    const res = await request(app).delete(`/api/transactions/data/${saved.transaction_id}`).set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ transaction_id: saved.transaction_id });

    const list = await request(app).get("/api/transactions/data").set(authHeader(user));
    expect(list.body.rows).toEqual([]);
  });

  it("returns 404 and keeps the row when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const saved = await addTransaction(owner);

    const res = await request(app).delete(`/api/transactions/data/${saved.transaction_id}`).set(authHeader(other));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Transaction not found" });

    const list = await request(app).get("/api/transactions/data").set(authHeader(owner));
    expect(list.body.rows).toHaveLength(1);
  });

  it("returns 404 when deleting the same transaction twice", async () => {
    const user = await createUser();
    const saved = await addTransaction(user);
    await request(app).delete(`/api/transactions/data/${saved.transaction_id}`).set(authHeader(user));

    const res = await request(app).delete(`/api/transactions/data/${saved.transaction_id}`).set(authHeader(user));

    expect(res.status).toBe(404);
  });

  it.each(["abc", "0", "-3"])("returns 400 for id %s", async (id) => {
    const user = await createUser();

    const res = await request(app).delete(`/api/transactions/data/${id}`).set(authHeader(user));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid transaction id" });
  });
});
