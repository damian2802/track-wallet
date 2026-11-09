import { describe, expect, it } from "vitest";
import request from "supertest";
import { app, authHeader, createUser } from "../helpers.js";

describe("GET /api/transactions/categories", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/transactions/categories");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: "Please sign in again" });
  });

  it("gives a new user the default categories, sorted by name", async () => {
    const user = await createUser();

    const res = await request(app).get("/api/transactions/categories").set(authHeader(user));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(9);

    const names = res.body.map((c: { category_name: string }) => c.category_name);
    expect(names).toEqual([...names].sort());
    expect(names).toContain("Salary");
  });

  it("returns exactly the fields in GetUserCategories", async () => {
    const user = await createUser();

    const res = await request(app).get("/api/transactions/categories").set(authHeader(user));
    const salary = res.body.find((c: { category_name: string }) => c.category_name === "Salary");

    expect(salary).toEqual({
      id: expect.any(String),
      category_name: "Salary",
      category_type: "INCOME",
      default_value: true,
    });
  });

  it("only returns the signed-in user's categories", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");

    const res = await request(app).get("/api/transactions/categories").set(authHeader(userB));
    const ids = res.body.map((c: { id: string }) => c.id);

    expect(ids).toHaveLength(9);
    for (const category of userA.categories) {
      expect(ids).not.toContain(category.id);
    }
  });
});
