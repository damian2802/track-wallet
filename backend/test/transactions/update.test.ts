import { describe, expect, it } from "vitest";
import request from "supertest";
import { addTransaction, app, authHeader, createUser } from "../helpers.js";

describe("PUT /api/transactions/data/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).put("/api/transactions/data/1").send({ amount: 5 });

    expect(res.status).toBe(401);
  });

  it("updates every field and returns the joined row", async () => {
    const user = await createUser();
    const saved = await addTransaction(user);

    const res = await request(app)
      .put(`/api/transactions/data/${saved.transaction_id}`)
      .set(authHeader(user))
      .send({ category_id: user.incomeCategoryId, description: "Pay", amount: 3000, transaction_date: "2026-10-25" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: saved.transaction_id,
      category_id: user.incomeCategoryId,
      description: "Pay",
      amount: "3000.00",
      transaction_date: expect.stringMatching(/^2026-10-25/),
      category_name: "Salary",
      category_type: "INCOME",
      fuel: null,
      saving: null,
      maintenance: null,
      recurring_id: null,
    });
  });

  it("only changes the fields that were sent", async () => {
    const user = await createUser();
    const saved = await addTransaction(user, { description: "Lunch", amount: 12.5 });

    const res = await request(app)
      .put(`/api/transactions/data/${saved.transaction_id}`)
      .set(authHeader(user))
      .send({ amount: 20 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...saved, amount: "20.00" });
  });

  it("returns 404 and leaves the row alone when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const saved = await addTransaction(owner, { amount: 12.5 });

    const res = await request(app)
      .put(`/api/transactions/data/${saved.transaction_id}`)
      .set(authHeader(other))
      .send({ amount: 999 });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Transaction not found" });

    const list = await request(app).get("/api/transactions/data").set(authHeader(owner));
    expect(list.body.rows[0].amount).toBe("12.50");
  });

  it("returns 404 for a transaction that doesn't exist", async () => {
    const user = await createUser();

    const res = await request(app).put("/api/transactions/data/999999").set(authHeader(user)).send({ amount: 5 });

    expect(res.status).toBe(404);
  });

  it("returns 404 when moving a transaction to another user's category", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    const saved = await addTransaction(userB);

    const res = await request(app)
      .put(`/api/transactions/data/${saved.transaction_id}`)
      .set(authHeader(userB))
      .send({ category_id: userA.incomeCategoryId });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
  });

  it.each([
    ["a non-numeric id", "abc", { amount: 5 }, "Invalid transaction id"],
    ["a zero id", "0", { amount: 5 }, "Invalid transaction id"],
    ["an empty body", "1", {}, "Nothing to update"],
    ["a negative amount", "1", { amount: -1 }, "Amount must be a positive number up to 9,999,999,999.99"],
    ["an invalid date", "1", { transaction_date: "nope" }, "Invalid transaction date"],
    ["a non-string description", "1", { description: 42 }, "Invalid description"],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();

    const res = await request(app).put(`/api/transactions/data/${id}`).set(authHeader(user)).send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
