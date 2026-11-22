import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse } from "@project/shared-types/transactions";
import type { Category } from "@project/shared-types/categories";
import type { RecurringTransaction } from "@project/shared-types/recurring";
import { addCategory, addRecurring, addTransaction, app, authHeader, createUser, type TestUser } from "../helpers.js";

const deleteCategory = (user: TestUser, id: string, query: Record<string, string> = {}) =>
  request(app).delete(`/api/categories/${id}`).set(authHeader(user)).query(query);

const listCategories = async (user: TestUser) =>
  (await request(app).get("/api/categories").set(authHeader(user))).body as Category[];

const listTransactions = async (user: TestUser) =>
  ((await request(app).get("/api/transactions/data").set(authHeader(user))).body as GetUserTransactionsResponse).rows;

describe("DELETE /api/categories/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/categories/1");

    expect(res.status).toBe(401);
  });

  it("deletes a category with no transactions", async () => {
    const user = await createUser();
    const created = await addCategory(user);

    const res = await deleteCategory(user, created.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      category_id: created.id,
      reassigned_to: null,
      moved_transaction_ids: [],
      deleted_transaction_ids: [],
      moved_recurring_ids: [],
      deleted_recurring_ids: [],
    });
    expect((await listCategories(user)).map((c) => c.id)).not.toContain(created.id);
  });

  it("ignores reassign_to when the category has no transactions", async () => {
    const user = await createUser();
    const created = await addCategory(user);

    const res = await deleteCategory(user, created.id, { reassign_to: user.incomeCategoryId });

    expect(res.status).toBe(200);
    expect(res.body.reassigned_to).toBeNull();
  });

  it("returns 403 and keeps the category for a default category", async () => {
    const user = await createUser();

    const res = await deleteCategory(user, user.expenseCategoryId);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ message: "Default categories can't be deleted" });
    expect((await listCategories(user)).map((c) => c.id)).toContain(user.expenseCategoryId);
  });

  it("returns 409 with the count and changes nothing when the category has transactions and no choice was sent", async () => {
    const user = await createUser();
    const created = await addCategory(user);
    await addTransaction(user, { category_id: created.id });
    await addTransaction(user, { category_id: created.id });

    const res = await deleteCategory(user, created.id);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      message: "This category has 2 transactions. Move them to another category or delete them too",
    });
    expect((await listCategories(user)).find((c) => c.id === created.id)?.transaction_count).toBe(2);
  });

  it("uses the singular for one transaction", async () => {
    const user = await createUser();
    const created = await addCategory(user);
    await addTransaction(user, { category_id: created.id });

    const res = await deleteCategory(user, created.id);

    expect(res.body).toEqual({
      message: "This category has 1 transaction. Move them to another category or delete them too",
    });
  });

  it("moves the transactions to reassign_to and then deletes the category", async () => {
    const user = await createUser();
    const created = await addCategory(user, { category_name: "Groceries" });
    const first = await addTransaction(user, { category_id: created.id, transaction_date: "2026-11-01" });
    const second = await addTransaction(user, { category_id: created.id, transaction_date: "2026-11-02" });
    const untouched = await addTransaction(user, { category_id: user.incomeCategoryId, transaction_date: "2026-11-03" });

    const res = await deleteCategory(user, created.id, { reassign_to: user.expenseCategoryId });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      category_id: created.id,
      reassigned_to: user.expenseCategoryId,
      moved_transaction_ids: [first.transaction_id, second.transaction_id],
      deleted_transaction_ids: [],
      moved_recurring_ids: [],
      deleted_recurring_ids: [],
    });

    const rows = await listTransactions(user);
    expect(rows).toHaveLength(3);
    for (const id of [first.transaction_id, second.transaction_id]) {
      expect(rows.find((r) => r.transaction_id === id)).toMatchObject({
        category_id: user.expenseCategoryId,
        category_name: "Food & Drinks",
      });
    }
    expect(rows.find((r) => r.transaction_id === untouched.transaction_id)?.category_id).toBe(user.incomeCategoryId);
    expect((await listCategories(user)).map((c) => c.id)).not.toContain(created.id);
  });

  it("deletes the transactions too when delete_transactions=true", async () => {
    const user = await createUser();
    const created = await addCategory(user);
    const doomed = await addTransaction(user, { category_id: created.id });
    const kept = await addTransaction(user);

    const res = await deleteCategory(user, created.id, { delete_transactions: "true" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      category_id: created.id,
      reassigned_to: null,
      moved_transaction_ids: [],
      deleted_transaction_ids: [doomed.transaction_id],
      moved_recurring_ids: [],
      deleted_recurring_ids: [],
    });
    expect((await listTransactions(user)).map((r) => r.transaction_id)).toEqual([kept.transaction_id]);
  });

  it("returns 422 and changes nothing when reassign_to has a different type", async () => {
    const user = await createUser();
    const created = await addCategory(user);
    await addTransaction(user, { category_id: created.id });

    const res = await deleteCategory(user, created.id, { reassign_to: user.incomeCategoryId });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "Transactions can only be moved to a category of the same type" });
    expect((await listCategories(user)).find((c) => c.id === created.id)?.transaction_count).toBe(1);
  });

  it("returns 404 and changes nothing when reassign_to belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const created = await addCategory(owner);
    await addTransaction(owner, { category_id: created.id });

    const res = await deleteCategory(owner, created.id, { reassign_to: other.expenseCategoryId });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category to move the transactions to was not found" });
    expect((await listCategories(owner)).find((c) => c.id === created.id)?.transaction_count).toBe(1);
    expect((await listCategories(other)).find((c) => c.id === other.expenseCategoryId)?.transaction_count).toBe(0);
  });

  it("returns 404 and keeps the category and its transactions when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const created = await addCategory(owner);
    await addTransaction(owner, { category_id: created.id });

    const res = await deleteCategory(other, created.id, { delete_transactions: "true" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
    expect((await listCategories(owner)).find((c) => c.id === created.id)?.transaction_count).toBe(1);
    expect(await listTransactions(owner)).toHaveLength(1);
  });

  it("returns 404 for a category that doesn't exist", async () => {
    const user = await createUser();

    const res = await deleteCategory(user, "999999");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
  });

  it.each([
    ["a zero id", "0", {}, "Invalid category id"],
    ["a non-numeric id", "abc", {}, "Invalid category id"],
    ["a non-numeric reassign_to", "1", { reassign_to: "abc" }, "Invalid reassign_to"],
    ["a zero reassign_to", "1", { reassign_to: "0" }, "Invalid reassign_to"],
    ["a delete_transactions that isn't true/false", "1", { delete_transactions: "yes" }, "delete_transactions must be true or false"],
    ["both reassign_to and delete_transactions", "1", { reassign_to: "2", delete_transactions: "true" }, "Send either reassign_to or delete_transactions, not both"],
    ["reassign_to the same category", "5", { reassign_to: "5" }, "Transactions can't be moved to the category being deleted"],
  ])("returns 400 for %s", async (_case, id, query, message) => {
    const user = await createUser();

    const res = await deleteCategory(user, id, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  describe("with recurring items", () => {
    const listRecurring = async (user: TestUser) =>
      (await request(app).get("/api/recurring").set(authHeader(user))).body as RecurringTransaction[];

    it("counts a category with only recurring items as in use and returns 409", async () => {
      const user = await createUser();
      const created = await addCategory(user);
      await addRecurring(user, { category_id: created.id });

      const res = await deleteCategory(user, created.id);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        message: "This category has 1 recurring item. Move them to another category or delete them too",
      });
      expect(await listRecurring(user)).toHaveLength(1);
    });

    it("names both transactions and recurring items in the 409 message", async () => {
      const user = await createUser();
      const created = await addCategory(user);
      await addTransaction(user, { category_id: created.id });
      await addTransaction(user, { category_id: created.id });
      await addRecurring(user, { category_id: created.id });
      await addRecurring(user, { category_id: created.id });

      const res = await deleteCategory(user, created.id);

      expect(res.body).toEqual({
        message: "This category has 2 transactions and 2 recurring items. Move them to another category or delete them too",
      });
    });

    it("moves the recurring items with the transactions to reassign_to", async () => {
      const user = await createUser();
      const created = await addCategory(user);
      const moved = await addTransaction(user, { category_id: created.id });
      const item = await addRecurring(user, { category_id: created.id });
      const other = await addRecurring(user);

      const res = await deleteCategory(user, created.id, { reassign_to: user.expenseCategoryId });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        category_id: created.id,
        reassigned_to: user.expenseCategoryId,
        moved_transaction_ids: [moved.transaction_id],
        deleted_transaction_ids: [],
        moved_recurring_ids: [item.id],
        deleted_recurring_ids: [],
      });
      const items = await listRecurring(user);
      expect(items.find((r) => r.id === item.id)).toMatchObject({
        category_id: user.expenseCategoryId,
        category_name: "Food & Drinks",
      });
      expect(items.find((r) => r.id === other.id)).toEqual(other);
    });

    it("deletes the recurring items too when delete_transactions=true", async () => {
      const user = await createUser();
      const created = await addCategory(user);
      const item = await addRecurring(user, { category_id: created.id });
      const kept = await addRecurring(user);

      const res = await deleteCategory(user, created.id, { delete_transactions: "true" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        category_id: created.id,
        reassigned_to: null,
        moved_transaction_ids: [],
        deleted_transaction_ids: [],
        moved_recurring_ids: [],
        deleted_recurring_ids: [item.id],
      });
      expect(await listRecurring(user)).toEqual([kept]);
    });

    it("shows recurring_count on the category", async () => {
      const user = await createUser();
      const created = await addCategory(user);
      await addRecurring(user, { category_id: created.id });

      const category = (await listCategories(user)).find((c) => c.id === created.id);

      expect(category).toMatchObject({ transaction_count: 0, recurring_count: 1 });
    });
  });
});
