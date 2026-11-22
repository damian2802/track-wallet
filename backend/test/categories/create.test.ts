import { describe, expect, it } from "vitest";
import request from "supertest";
import { addCategory, addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const postCategory = (user: TestUser, body: unknown) =>
  request(app).post("/api/categories").set(authHeader(user)).send(body as object);

describe("POST /api/categories", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/categories").send({ category_name: "X", category_type: "EXPENSE" });

    expect(res.status).toBe(401);
  });

  it.each(["INCOME", "EXPENSE", "SAVING"] as const)("creates a %s category and returns it", async (type) => {
    const user = await createUser();

    const res = await postCategory(user, { category_name: "Side hustle", category_type: type });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      category_name: "Side hustle",
      category_type: type,
      default_value: false,
      category_key: null,
      transaction_count: 0,
      recurring_count: 0,
    });
  });

  it("trims the name", async () => {
    const user = await createUser();

    const res = await postCategory(user, { category_name: "  Groceries  ", category_type: "EXPENSE" });

    expect(res.status).toBe(200);
    expect(res.body.category_name).toBe("Groceries");
  });

  it("can be used for a transaction straight away", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Kids" });

    const saved = await addTransaction(user, { category_id: created.id });

    expect(saved.category_id).toBe(created.id);
    expect(saved.category_name).toBe("Kids");
    expect(saved.category_type).toBe("EXPENSE");
  });

  it.each([
    ["an existing default name", "Salary"],
    ["a different case of an existing name", "food & DRINKS"],
    ["an existing name with spaces around it", "  Debt "],
  ])("returns 409 for %s", async (_case, name) => {
    const user = await createUser();

    const res = await postCategory(user, { category_name: name, category_type: "EXPENSE" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "A category with this name already exists" });
  });

  it("allows the same name as another user's category", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addCategory(userA, { category_name: "Groceries" });

    const res = await postCategory(userB, { category_name: "Groceries", category_type: "EXPENSE" });

    expect(res.status).toBe(200);
  });

  it.each([
    ["a missing name", { category_type: "EXPENSE" }, "Invalid category name"],
    ["a non-string name", { category_name: 5, category_type: "EXPENSE" }, "Invalid category name"],
    ["an empty name", { category_name: "", category_type: "EXPENSE" }, "Category name must be 1 to 50 characters"],
    ["a blank name", { category_name: "   ", category_type: "EXPENSE" }, "Category name must be 1 to 50 characters"],
    ["a 51-character name", { category_name: "a".repeat(51), category_type: "EXPENSE" }, "Category name must be 1 to 50 characters"],
    ["a missing type", { category_name: "Groceries" }, "Invalid category type"],
    ["an unknown type", { category_name: "Groceries", category_type: "TRANSFER" }, "Invalid category type"],
    ["a lowercase type", { category_name: "Groceries", category_type: "expense" }, "Invalid category type"],
  ])("returns 400 for %s", async (_case, body, message) => {
    const user = await createUser();

    const res = await postCategory(user, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  it("accepts a 50-character name", async () => {
    const user = await createUser();

    const res = await postCategory(user, { category_name: "a".repeat(50), category_type: "EXPENSE" });

    expect(res.status).toBe(200);
  });
});
