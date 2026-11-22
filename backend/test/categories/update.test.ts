import { describe, expect, it } from "vitest";
import request from "supertest";
import type { Category } from "@project/shared-types/categories";
import { addCategory, addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const putCategory = (user: TestUser, id: string, body: unknown) =>
  request(app).put(`/api/categories/${id}`).set(authHeader(user)).send(body as object);

const findCategory = async (user: TestUser, id: string) => {
  const res = await request(app).get("/api/categories").set(authHeader(user));
  return (res.body as Category[]).find((c) => c.id === id);
};

describe("PUT /api/categories/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).put("/api/categories/1").send({ category_name: "X" });

    expect(res.status).toBe(401);
  });

  it("renames a category and returns it with its transaction count", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Groceries" });
    await addTransaction(user, { category_id: created.id });

    const res = await putCategory(user, created.id, { category_name: "  Supermarket " });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: created.id,
      category_name: "Supermarket",
      category_type: "EXPENSE",
      default_value: false,
      category_key: null,
      transaction_count: 1,
      recurring_count: 0,
    });
  });

  it("changes the type of a user-created category, and its transactions follow", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Emergency fund" });
    const saved = await addTransaction(user, { category_id: created.id });

    const res = await putCategory(user, created.id, { category_type: "SAVING" });

    expect(res.status).toBe(200);
    expect(res.body.category_type).toBe("SAVING");
    expect(res.body.category_name).toBe("Emergency fund");

    const list = await request(app).get("/api/transactions/data").set(authHeader(user));
    expect(list.body.rows[0]).toMatchObject({ transaction_id: saved.transaction_id, category_type: "SAVING" });
  });

  it("renames a default category", async () => {
    const user = await createUser();

    const res = await putCategory(user, user.expenseCategoryId, { category_name: "Eating out" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ category_name: "Eating out", category_type: "EXPENSE", default_value: true });
  });

  it("returns 403 and leaves the type alone when changing a default category's type", async () => {
    const user = await createUser();

    const res = await putCategory(user, user.savingCategoryId, { category_name: "Savings", category_type: "EXPENSE" });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ message: "The type of a default category can't be changed" });
    expect(await findCategory(user, user.savingCategoryId)).toMatchObject({
      category_name: "Saving",
      category_type: "SAVING",
    });
  });

  it("allows sending a default category's current type", async () => {
    const user = await createUser();

    const res = await putCategory(user, user.incomeCategoryId, { category_name: "Pay", category_type: "INCOME" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ category_name: "Pay", category_type: "INCOME" });
  });

  it("returns 409 when the new name is used by another of the user's categories", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Groceries" });

    const res = await putCategory(user, created.id, { category_name: "salary" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "A category with this name already exists" });
  });

  it("allows changing only the case of a category's own name", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "groceries" });

    const res = await putCategory(user, created.id, { category_name: "Groceries" });

    expect(res.status).toBe(200);
    expect(res.body.category_name).toBe("Groceries");
  });

  it("returns 404 and leaves the category alone when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const created = await addCategory(owner, { category_name: "Groceries" });

    const res = await putCategory(other, created.id, { category_name: "Stolen" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
    expect((await findCategory(owner, created.id))?.category_name).toBe("Groceries");
  });

  it("returns 404 for a category that doesn't exist", async () => {
    const user = await createUser();

    const res = await putCategory(user, "999999", { category_name: "Ghost" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
  });

  it.each([
    ["a zero id", "0", { category_name: "X" }, "Invalid category id"],
    ["a non-numeric id", "abc", { category_name: "X" }, "Invalid category id"],
    ["an empty body", "1", {}, "Nothing to update"],
    ["a non-string name", "1", { category_name: 5 }, "Invalid category name"],
    ["a blank name", "1", { category_name: "  " }, "Category name must be 1 to 50 characters"],
    ["a 51-character name", "1", { category_name: "a".repeat(51) }, "Category name must be 1 to 50 characters"],
    ["an unknown type", "1", { category_type: "TRANSFER" }, "Invalid category type"],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();

    const res = await putCategory(user, id, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
