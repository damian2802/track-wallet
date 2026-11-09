import { randomUUID } from "node:crypto";
import request from "supertest";
import type { Category, CategoryType, GetUserCategories, Transaction } from "@project/shared-types";
import app from "../src/app.js";

export { app };

// Meets the password rules in src/lib/password-validation-plugin.ts.
const TEST_PASSWORD = "Passw0rd123";

export interface TestUser {
  token: string;
  email: string;
  categories: GetUserCategories[];
  /** The default "Salary" category. */
  incomeCategoryId: string;
  /** The default "Food & Drinks" category. */
  expenseCategoryId: string;
  /** The default "Saving" category. */
  savingCategoryId: string;
}

export const authHeader = (user: { token: string }) => ({ Authorization: `Bearer ${user.token}` });

/**
 * Signs up a fresh user through the real better-auth endpoint (so the default
 * categories hook runs too) and returns their bearer token and categories.
 */
export async function createUser(name = "Test User"): Promise<TestUser> {
  const email = `user-${randomUUID()}@example.com`;

  const signUp = await request(app)
    .post("/api/auth/sign-up/email")
    .set("Origin", "http://localhost")
    .send({ name, email, password: TEST_PASSWORD });

  if (signUp.status !== 200) {
    throw new Error(`sign-up failed: ${signUp.status} ${JSON.stringify(signUp.body)}`);
  }
  const token = signUp.headers["set-auth-token"];
  if (!token) throw new Error("sign-up response had no set-auth-token header");

  const res = await request(app).get("/api/transactions/categories").set(authHeader({ token }));
  const categories = res.body as GetUserCategories[];

  const income = categories.find((c) => c.category_name === "Salary");
  const expense = categories.find((c) => c.category_name === "Food & Drinks");
  const saving = categories.find((c) => c.category_name === "Saving");
  if (!income || !expense || !saving) throw new Error("default categories were not created");

  return {
    token,
    email,
    categories,
    incomeCategoryId: income.id,
    expenseCategoryId: expense.id,
    savingCategoryId: saving.id,
  };
}

export interface CategoryInput {
  category_name?: string;
  category_type?: CategoryType;
}

/** Adds a category for the user through the API; defaults to an expense named "Groceries". */
export async function addCategory(user: TestUser, input: CategoryInput = {}): Promise<Category> {
  const res = await request(app)
    .post("/api/categories")
    .set(authHeader(user))
    .send({ category_name: "Groceries", category_type: "EXPENSE", ...input });

  if (res.status !== 200) {
    throw new Error(`addCategory failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Category;
}

export interface TransactionInput {
  category_id?: string | number;
  description?: string;
  amount?: number | string;
  transaction_date?: string;
}

/** Adds a transaction for the user through the API; defaults to a RM 12.50 expense. */
export async function addTransaction(user: TestUser, input: TransactionInput = {}): Promise<Transaction> {
  const res = await request(app)
    .post("/api/transactions/data")
    .set(authHeader(user))
    .send({
      category_id: user.expenseCategoryId,
      description: "Lunch",
      amount: 12.5,
      transaction_date: "2026-11-09",
      ...input,
    });

  if (res.status !== 200) {
    throw new Error(`addTransaction failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Transaction;
}
