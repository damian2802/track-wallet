import { describe, expect, it } from "vitest";
import request from "supertest";
import { addSavingAccount, app, authHeader, createUser } from "../helpers.js";

const NAME_MESSAGE = "Account name must be 1 to 50 characters";

describe("POST /api/saving-accounts", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/saving-accounts").send({ name: "ASNB", account_type: "INVESTMENT" });

    expect(res.status).toBe(401);
  });

  it("returns the saved account in the same shape as the list", async () => {
    const user = await createUser();

    const res = await request(app)
      .post("/api/saving-accounts")
      .set(authHeader(user))
      .send({ name: "  BSN  ", account_type: "SAVINGS" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      name: "BSN",
      account_type: "SAVINGS",
      archived: false,
      transaction_count: 0,
      contributed: 0,
      current_value: 0,
      gain: 0,
      gain_pct: null,
      last_valued_at: null,
    });

    const list = await request(app).get("/api/saving-accounts").set(authHeader(user));
    expect(list.body).toEqual([res.body]);
  });

  it("returns 409 for a name the user already has, in any case", async () => {
    const user = await createUser();
    await addSavingAccount(user, { name: "Moomoo" });

    const res = await request(app)
      .post("/api/saving-accounts")
      .set(authHeader(user))
      .send({ name: "MOOMOO", account_type: "INVESTMENT" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "An account with this name already exists" });
  });

  it("allows the same name as another user's account", async () => {
    const other = await createUser("Other");
    await addSavingAccount(other, { name: "ASNB" });
    const user = await createUser();

    const res = await request(app)
      .post("/api/saving-accounts")
      .set(authHeader(user))
      .send({ name: "ASNB", account_type: "INVESTMENT" });

    expect(res.status).toBe(200);
  });

  it.each([
    ["a missing name", { account_type: "INVESTMENT" }, "Invalid account name"],
    ["a non-string name", { name: 12, account_type: "INVESTMENT" }, "Invalid account name"],
    ["a blank name", { name: "   ", account_type: "INVESTMENT" }, NAME_MESSAGE],
    ["a name over 50 characters", { name: "x".repeat(51), account_type: "INVESTMENT" }, NAME_MESSAGE],
    ["a missing type", { name: "ASNB" }, "Invalid account type"],
    ["an unknown type", { name: "ASNB", account_type: "CRYPTO" }, "Invalid account type"],
  ])("returns 400 for %s", async (_case, body, message) => {
    const user = await createUser();

    const res = await request(app).post("/api/saving-accounts").set(authHeader(user)).send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
