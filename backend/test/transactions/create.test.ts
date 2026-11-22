import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, authHeader, createUser } from "../helpers.js";

const AMOUNT_MESSAGE = "Amount must be a positive number up to 9,999,999,999.99";

describe("POST /api/transactions/data", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/transactions/data").send({});

    expect(res.status).toBe(401);
  });

  it("returns the saved row in the same shape as the list", async () => {
    const user = await createUser();

    const res = await request(app)
      .post("/api/transactions/data")
      .set(authHeader(user))
      .send({ category_id: user.expenseCategoryId, description: "Lunch", amount: 12.5, transaction_date: "2026-11-09" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: expect.any(String),
      category_id: user.expenseCategoryId,
      description: "Lunch",
      amount: "12.50",
      transaction_date: expect.stringMatching(/^2026-11-09/),
      category_name: "Food & Drinks",
      category_type: "EXPENSE",
      fuel: null,
      saving: null,
      maintenance: null,
      recurring_id: null,
    });

    const list = await request(app).get("/api/transactions/data").set(authHeader(user));
    expect(list.body.rows).toEqual([res.body]);
  });

  it("accepts the largest amount the column can hold", async () => {
    const user = await createUser();

    const res = await request(app)
      .post("/api/transactions/data")
      .set(authHeader(user))
      .send({ category_id: user.expenseCategoryId, description: "Big", amount: 9_999_999_999.99, transaction_date: "2026-11-09" });

    expect(res.status).toBe(200);
    expect(res.body.amount).toBe("9999999999.99");
  });

  it("returns 404 for a category that belongs to another user", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");

    const res = await request(app)
      .post("/api/transactions/data")
      .set(authHeader(userB))
      .send({ category_id: userA.expenseCategoryId, description: "x", amount: 5, transaction_date: "2026-11-09" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });

    const list = await request(app).get("/api/transactions/data").set(authHeader(userB));
    expect(list.body.rows).toEqual([]);
  });

  it.each([
    ["missing category", { category_id: undefined }, "Invalid category"],
    ["non-numeric category", { category_id: "abc" }, "Invalid category"],
    ["description not a string", { description: 123 }, "Invalid description"],
    ["missing amount", { amount: undefined }, AMOUNT_MESSAGE],
    ["zero amount", { amount: 0 }, AMOUNT_MESSAGE],
    ["negative amount", { amount: -5 }, AMOUNT_MESSAGE],
    ["non-numeric amount", { amount: "abc" }, AMOUNT_MESSAGE],
    ["amount too large for the column", { amount: 10_000_000_000 }, AMOUNT_MESSAGE],
    ["missing date", { transaction_date: undefined }, "Invalid transaction date"],
    ["invalid date", { transaction_date: "not-a-date" }, "Invalid transaction date"],
  ])("returns 400 for %s", async (_case, override, message) => {
    const user = await createUser();
    const body = {
      category_id: user.expenseCategoryId,
      description: "Lunch",
      amount: 12.5,
      transaction_date: "2026-11-09",
      ...override,
    };

    const res = await request(app).post("/api/transactions/data").set(authHeader(user)).send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
