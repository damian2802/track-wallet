import { describe, expect, it } from "vitest";
import request from "supertest";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { addSaving, addSavingAccount, app, authHeader, createUser, type TestUser } from "../helpers.js";

const putAccount = (user: TestUser, id: string | number, body: object) =>
  request(app).put(`/api/saving-accounts/${id}`).set(authHeader(user)).send(body);

const listAccounts = async (user: TestUser) =>
  (await request(app).get("/api/saving-accounts").set(authHeader(user))).body as SavingAccount[];

describe("PUT /api/saving-accounts/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).put("/api/saving-accounts/1").send({ name: "ASNB" });

    expect(res.status).toBe(401);
  });

  it("updates every field and returns the account with its numbers", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user, { name: "Momoo" });
    await addSaving(user, account, { amount: 350 });

    const res = await putAccount(user, account.id, { name: "Moomoo", account_type: "SAVINGS", archived: true });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: account.id,
      name: "Moomoo",
      account_type: "SAVINGS",
      archived: true,
      transaction_count: 1,
      contributed: 350,
      current_value: 350,
      gain: 0,
      gain_pct: 0,
      last_valued_at: null,
    });
    expect(await listAccounts(user)).toEqual([res.body]);
  });

  it("only changes the fields that were sent", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user, { name: "BSN", account_type: "SAVINGS" });

    const res = await putAccount(user, account.id, { archived: true });

    expect(res.body).toMatchObject({ name: "BSN", account_type: "SAVINGS", archived: true });
  });

  it("allows keeping the same name in another case", async () => {
    const user = await createUser();
    const account = await addSavingAccount(user, { name: "asnb" });

    const res = await putAccount(user, account.id, { name: "ASNB" });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("ASNB");
  });

  it("returns 409 when renaming to another account's name", async () => {
    const user = await createUser();
    await addSavingAccount(user, { name: "ASNB" });
    const bsn = await addSavingAccount(user, { name: "BSN" });

    const res = await putAccount(user, bsn.id, { name: "asnb" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "An account with this name already exists" });
  });

  it("returns 404 and leaves the account alone when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const account = await addSavingAccount(owner);

    const res = await putAccount(other, account.id, { name: "Mine" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
    expect((await listAccounts(owner))[0].name).toBe("ASNB");
  });

  it("returns 404 for an account that doesn't exist", async () => {
    const user = await createUser();

    const res = await putAccount(user, 999999, { name: "ASNB" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Account not found" });
  });

  it.each([
    ["a zero id", "0", { name: "ASNB" }, "Invalid account id"],
    ["a non-numeric id", "abc", { name: "ASNB" }, "Invalid account id"],
    ["an empty body", "1", {}, "Nothing to update"],
    ["a blank name", "1", { name: " " }, "Account name must be 1 to 50 characters"],
    ["a non-string name", "1", { name: 5 }, "Invalid account name"],
    ["an unknown type", "1", { account_type: "CASH" }, "Invalid account type"],
    ["a non-boolean archived", "1", { archived: "yes" }, "archived must be true or false"],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();

    const res = await putAccount(user, id, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
