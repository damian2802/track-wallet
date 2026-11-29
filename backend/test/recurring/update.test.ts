import { describe, expect, it } from "vitest";
import request from "supertest";
import type { RecurringTransaction } from "@project/shared-types/recurring";
import { addRecurring, addSavingAccount, app, authHeader, createUser, runSchedulerOn, setToday, type TestUser } from "../helpers.js";
import * as recurringService from "../../src/api/recurring/services/recurringServices.js";

const putRecurring = (user: { token: string }, id: string | number, body: object) =>
  request(app).put(`/api/recurring/${id}`).set(authHeader(user)).send(body);

const getById = async (user: TestUser, id: string) => {
  const res = await request(app).get("/api/recurring").set(authHeader(user));
  return (res.body as RecurringTransaction[]).find((r) => r.id === id);
};

describe("PUT /api/recurring/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).put("/api/recurring/1").send({ amount: 5 });

    expect(res.status).toBe(401);
  });

  it("updates every field and returns the item in the list shape", async () => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const res = await putRecurring(user, saved.id, {
      category_id: user.incomeCategoryId,
      description: "Salary",
      amount: 4200.75,
      frequency: "YEARLY",
      day_of_month: 25,
      month_of_year: 6,
      start_month: "2099-01",
      end_month: "2110-06",
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ...saved,
      category_id: user.incomeCategoryId,
      category_name: "Salary",
      category_type: "INCOME",
      description: "Salary",
      amount: "4200.75",
      frequency: "YEARLY",
      day_of_month: 25,
      month_of_year: 6,
      start_month: "2099-01",
      end_month: "2110-06",
      next_run_date: "2099-06-25",
    });
    expect(await getById(user, saved.id)).toEqual(res.body);
  });

  it("only changes the fields that were sent", async () => {
    const user = await createUser();
    const saved = await addRecurring(user, { end_month: "2100-01" });

    const res = await putRecurring(user, saved.id, { amount: 45 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...saved, amount: "45.00" });
  });

  it("clears the end date with null", async () => {
    const user = await createUser();
    const saved = await addRecurring(user, { end_month: "2100-01" });

    const res = await putRecurring(user, saved.id, { end_month: null });

    expect(res.body).toEqual({ ...saved, end_month: null });
  });

  it("drops the month when a yearly item becomes monthly", async () => {
    const user = await createUser();
    const saved = await addRecurring(user, { frequency: "YEARLY", day_of_month: 12, month_of_year: 3 });

    const res = await putRecurring(user, saved.id, { frequency: "MONTHLY" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...saved, frequency: "MONTHLY", month_of_year: null, next_run_date: "2099-01-12" });
  });

  it("makes a monthly item yearly with the month sent", async () => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const res = await putRecurring(user, saved.id, { frequency: "YEARLY", month_of_year: 8 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...saved, frequency: "YEARLY", month_of_year: 8, next_run_date: "2099-08-05" });
  });

  it("switches an item off and back on", async () => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const off = await putRecurring(user, saved.id, { active: false });
    const on = await putRecurring(user, saved.id, { active: true });

    expect(off.body).toEqual({ ...saved, active: false });
    expect(on.body).toEqual(saved);
  });

  describe("rescheduling", () => {
    // These use the service with a fixed "today" and the scheduler, since the API uses the real date.
    const setUp = async () => {
      const user = await createUser();
      setToday("2026-11-01");
      const saved = await recurringService.addRecurring(
        user.id,
        {
          category_id: Number(user.expenseCategoryId),
          description: "Umobile",
          amount: 40,
          frequency: "MONTHLY",
          day_of_month: 5,
          month_of_year: null,
          start_month: "2026-01",
          end_month: null,
          saving_account_id: null,
        },
      );
      return { user, saved };
    };

    it("switching back on continues from the next date and doesn't add the months it was off", async () => {
      const { user, saved } = await setUp();
      setToday("2026-11-01");
      await recurringService.updateRecurring(user.id, { id: Number(saved.id), active: false });

      setToday("2027-02-10");
      const on = await recurringService.updateRecurring(user.id, { id: Number(saved.id), active: true });

      expect(on.next_run_date).toBe("2027-03-05");
      expect(await runSchedulerOn("2027-02-10")).toBe(0);
    });

    it("never moves back onto a date that was already added", async () => {
      const { user, saved } = await setUp();
      await runSchedulerOn("2026-11-05");

      // Changing the end date on the same day reschedules from today, which was already added.
      setToday("2026-11-05");
      const res = await recurringService.updateRecurring(
        user.id,
        { id: Number(saved.id), end_month: "2027-12" },
      );

      expect(res).toMatchObject({ last_run_date: "2026-11-05", next_run_date: "2026-12-05" });
      expect(await runSchedulerOn("2026-11-05")).toBe(0);
    });

    it("moves to the new day when the day changes", async () => {
      const { user, saved } = await setUp();

      setToday("2026-11-10");
      const res = await recurringService.updateRecurring(
        user.id,
        { id: Number(saved.id), day_of_month: 20 },
      );

      expect(res).toMatchObject({ day_of_month: 20, next_run_date: "2026-11-20" });
    });

    it("ends the item when the new end month is before its next date", async () => {
      const { user, saved } = await setUp();

      setToday("2026-11-01");
      const res = await recurringService.updateRecurring(
        user.id,
        { id: Number(saved.id), end_month: "2026-10" },
      );

      expect(res.next_run_date).toBeNull();
    });
  });

  describe("saving account", () => {
    it("links and unlinks an account on a Saving item", async () => {
      const user = await createUser();
      const asnb = await addSavingAccount(user);
      const saved = await addRecurring(user, { category_id: user.savingCategoryId });

      const linked = await putRecurring(user, saved.id, { saving_account_id: asnb.id });
      const unlinked = await putRecurring(user, saved.id, { saving_account_id: null });

      expect(linked.body).toMatchObject({ saving_account_id: asnb.id, saving_account_name: "ASNB" });
      expect(unlinked.body).toMatchObject({ saving_account_id: null, saving_account_name: null });
    });

    it("drops the account when the category moves off Saving", async () => {
      const user = await createUser();
      const asnb = await addSavingAccount(user);
      const saved = await addRecurring(user, { category_id: user.savingCategoryId, saving_account_id: asnb.id });

      const res = await putRecurring(user, saved.id, { category_id: user.expenseCategoryId });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ category_type: "EXPENSE", saving_account_id: null, saving_account_name: null });
    });

    it("keeps an account that was archived after it was linked", async () => {
      const user = await createUser();
      const asnb = await addSavingAccount(user);
      const saved = await addRecurring(user, { category_id: user.savingCategoryId, saving_account_id: asnb.id });
      await request(app).put(`/api/saving-accounts/${asnb.id}`).set(authHeader(user)).send({ archived: true });

      const res = await putRecurring(user, saved.id, { amount: 350, saving_account_id: asnb.id });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ amount: "350.00", saving_account_id: asnb.id });
    });

    it("returns 422 when linking an account to a non-Saving item", async () => {
      const user = await createUser();
      const asnb = await addSavingAccount(user);
      const saved = await addRecurring(user);

      const res = await putRecurring(user, saved.id, { saving_account_id: asnb.id });

      expect(res.status).toBe(422);
      expect(res.body).toEqual({ message: "A saving account can only be set on a Saving category" });
    });
  });

  it.each([
    ["a zero id", "0", { amount: 5 }, "Invalid recurring item id"],
    ["a text id", "abc", { amount: 5 }, "Invalid recurring item id"],
    ["an empty body", null, {}, "Nothing to update"],
    ["a zero category", null, { category_id: 0 }, "Invalid category"],
    ["a blank description", null, { description: " " }, "Description must be 1 to 100 characters"],
    ["a null description", null, { description: null }, "Invalid description"],
    ["a zero amount", null, { amount: 0 }, "Amount must be more than 0 and up to 9,999,999,999.99, with at most 2 decimals"],
    ["a weekly frequency", null, { frequency: "WEEKLY" }, "Frequency must be MONTHLY or YEARLY"],
    ["day 32", null, { day_of_month: 32 }, "Day must be a whole number from 1 to 31"],
    ["a null day", null, { day_of_month: null }, "Day must be a whole number from 1 to 31"],
    ["month 13", null, { month_of_year: 13 }, "Month must be a whole number from 1 to 12"],
    ["a month on a monthly item", null, { frequency: "MONTHLY", month_of_year: 3 }, "Only yearly items have a month"],
    ["yearly without a month", null, { frequency: "YEARLY" }, "A yearly item needs the month it repeats in"],
    ["31 April", null, { frequency: "YEARLY", day_of_month: 31, month_of_year: 4 }, "April has only 30 days"],
    ["an invalid start month", null, { start_month: "2099-1" }, "Start month must be YYYY-MM"],
    ["a null start month", null, { start_month: null }, "Start month must be YYYY-MM"],
    ["an invalid end month", null, { end_month: "never" }, "End month must be YYYY-MM"],
    ["an end month before the start", null, { end_month: "2098-12" }, "End month can't be before the start month"],
    ["a zero saving account", null, { saving_account_id: 0 }, "Invalid saving account"],
    ["a text active", null, { active: "yes" }, "active must be true or false"],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const res = await putRecurring(user, id ?? saved.id, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  it("returns 404 and leaves the item alone when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const saved = await addRecurring(owner);

    const res = await putRecurring(other, saved.id, { amount: 99 });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Recurring item not found" });
    expect(await getById(owner, saved.id)).toEqual(saved);
  });

  it("returns 404 for an item that doesn't exist", async () => {
    const user = await createUser();

    const res = await putRecurring(user, 999999, { amount: 99 });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Recurring item not found" });
  });

  it("returns 404 when moving to another user's category", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const saved = await addRecurring(owner);

    const res = await putRecurring(owner, saved.id, { category_id: other.expenseCategoryId });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Category not found" });
  });

  it("returns 422 when moving to the Fuel category", async () => {
    const user = await createUser();
    const saved = await addRecurring(user);

    const res = await putRecurring(user, saved.id, { category_id: user.fuelCategoryId });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "Fuel transactions can't repeat" });
  });
});
