import { randomUUID } from "node:crypto";
import request from "supertest";
import type { Transaction } from "@project/shared-types/transactions";
import type { Category, CategoryType } from "@project/shared-types/categories";
import type { FuelType, Vehicle } from "@project/shared-types/vehicles";
import type {
  AddAccountValuationResponse,
  SavingAccount,
  SavingAccountType,
} from "@project/shared-types/savingAccounts";
import { vi } from "vitest";
import type { RecurringFrequency, RecurringTransaction } from "@project/shared-types/recurring";
import { todayInMalaysia } from "../src/api/recurring/utils/schedule.js";
import app from "../src/app.js";
import * as recurringService from "../src/api/recurring/services/recurringServices.js";

export { app };

/**
 * Pins "today" (YYYY-MM-DD) for the recurring services until the test ends or
 * setToday is called again. See setup/clock.ts; every test starts on the real date.
 */
export const setToday = (day: string) => vi.mocked(todayInMalaysia).mockReturnValue(day);

/** Runs the recurring scheduler as on `day` (the hourly job in src/jobs runs it on the real date). */
export const runSchedulerOn = (day: string) => {
  setToday(day);
  return recurringService.createDueTransactions();
};

// Meets the password rules in src/lib/password-validation-plugin.ts.
const TEST_PASSWORD = "Passw0rd123";

export interface TestUser {
  /** The better-auth user id, for calling services directly (the recurring scheduler). */
  id: string;
  token: string;
  email: string;
  categories: Category[];
  /** The default "Salary" category. */
  incomeCategoryId: string;
  /** The default "Food & Drinks" category. */
  expenseCategoryId: string;
  /** The default "Saving" category. */
  savingCategoryId: string;
  /** The default "Fuel" category (category_key FUEL). */
  fuelCategoryId: string;
  /** The default "Car Maintenance" category (category_key MAINTENANCE). */
  maintenanceCategoryId: string;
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
  const id = (signUp.body as { user?: { id?: string } }).user?.id;
  if (!id) throw new Error("sign-up response had no user id");

  const res = await request(app).get("/api/categories").set(authHeader({ token }));
  const categories = res.body as Category[];

  const income = categories.find((c) => c.category_name === "Salary");
  const expense = categories.find((c) => c.category_name === "Food & Drinks");
  const saving = categories.find((c) => c.category_name === "Saving");
  const fuel = categories.find((c) => c.category_key === "FUEL");
  const maintenance = categories.find((c) => c.category_key === "MAINTENANCE");
  if (!income || !expense || !saving || !fuel || !maintenance) throw new Error("default categories were not created");

  return {
    id,
    token,
    email,
    categories,
    incomeCategoryId: income.id,
    expenseCategoryId: expense.id,
    savingCategoryId: saving.id,
    fuelCategoryId: fuel.id,
    maintenanceCategoryId: maintenance.id,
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

export interface VehicleInput {
  name?: string;
  plate?: string | null;
  fuel_type?: FuelType;
  tank_capacity_l?: number | null;
}

/** Adds a car for the user through the API; defaults to a petrol "Axia" with no plate or tank size. */
export async function addVehicle(user: TestUser, input: VehicleInput = {}): Promise<Vehicle> {
  const res = await request(app)
    .post("/api/vehicles")
    .set(authHeader(user))
    .send({ name: "Axia", fuel_type: "PETROL", ...input });

  if (res.status !== 200) {
    throw new Error(`addVehicle failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Vehicle;
}

export interface FillInput {
  amount?: number;
  transaction_date?: string;
  description?: string;
  liters?: number;
  is_full?: boolean;
  trip_km?: number | null;
  previous_trip_km?: number;
}

/**
 * Adds a fuel transaction for the car through the API; defaults to a full
 * RM 50 / 25 L fill on 2026-11-09 with no km.
 */
export async function addFill(user: TestUser, vehicle: Vehicle, input: FillInput = {}): Promise<Transaction> {
  const { amount = 50, transaction_date: transactionDate = "2026-11-09", description = "Petrol", ...fuel } = input;

  const res = await request(app)
    .post("/api/transactions/data")
    .set(authHeader(user))
    .send({
      category_id: user.fuelCategoryId,
      description,
      amount,
      transaction_date: transactionDate,
      fuel: { vehicle_id: Number(vehicle.id), liters: 25, is_full: true, ...fuel },
    });

  if (res.status !== 200) {
    throw new Error(`addFill failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Transaction;
}

export interface SavingAccountInput {
  name?: string;
  account_type?: SavingAccountType;
}

/** Adds a saving account for the user through the API; defaults to an "ASNB" investment. */
export async function addSavingAccount(user: TestUser, input: SavingAccountInput = {}): Promise<SavingAccount> {
  const res = await request(app)
    .post("/api/saving-accounts")
    .set(authHeader(user))
    .send({ name: "ASNB", account_type: "INVESTMENT", ...input });

  if (res.status !== 200) {
    throw new Error(`addSavingAccount failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as SavingAccount;
}

export interface SavingInput {
  amount?: number;
  transaction_date?: string;
  description?: string;
  category_id?: string;
  is_withdrawal?: boolean;
}

/**
 * Adds a transaction in the default Saving category linked to the account
 * (null = unlinked); defaults to a RM 300 deposit on 2026-11-09.
 */
export async function addSaving(
  user: TestUser,
  account: SavingAccount | null,
  input: SavingInput = {}
): Promise<Transaction> {
  const {
    amount = 300,
    transaction_date: transactionDate = "2026-11-09",
    description = "Saving",
    category_id: categoryId = user.savingCategoryId,
    is_withdrawal: isWithdrawal = false,
  } = input;

  const res = await request(app)
    .post("/api/transactions/data")
    .set(authHeader(user))
    .send({
      category_id: categoryId,
      description,
      amount,
      transaction_date: transactionDate,
      saving: { account_id: account === null ? null : Number(account.id), is_withdrawal: isWithdrawal },
    });

  if (res.status !== 200) {
    throw new Error(`addSaving failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Transaction;
}

/** Records what the account is worth on a day, through the API. */
export async function addValuation(
  user: TestUser,
  account: SavingAccount,
  value: number,
  valuationDate = "2026-11-10"
): Promise<AddAccountValuationResponse> {
  const res = await request(app)
    .post(`/api/saving-accounts/${account.id}/valuations`)
    .set(authHeader(user))
    .send({ valuation_date: valuationDate, value });

  if (res.status !== 200) {
    throw new Error(`addValuation failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as AddAccountValuationResponse;
}

export interface RecurringInput {
  category_id?: string | number;
  description?: string;
  amount?: number;
  frequency?: RecurringFrequency;
  day_of_month?: number;
  month_of_year?: number | null;
  start_month?: string;
  end_month?: string | null;
  saving_account_id?: string | number | null;
}

/**
 * Adds a recurring item through the API; defaults to "Umobile" RM 40 in the
 * default expense category, monthly on the 5th from 2099-01 (far in the
 * future, so its first date doesn't depend on the day the tests run).
 */
export async function addRecurring(user: TestUser, input: RecurringInput = {}): Promise<RecurringTransaction> {
  const res = await request(app)
    .post("/api/recurring")
    .set(authHeader(user))
    .send({
      category_id: user.expenseCategoryId,
      description: "Umobile",
      amount: 40,
      frequency: "MONTHLY",
      day_of_month: 5,
      start_month: "2099-01",
      ...input,
    });

  if (res.status !== 200) {
    throw new Error(`addRecurring failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as RecurringTransaction;
}

export interface MaintenanceInput {
  amount?: number;
  transaction_date?: string;
  description?: string;
  odometer_km?: number | null;
}

/** Adds a Car Maintenance transaction for the car through the API; defaults to a RM 250 "Service" on 2026-11-09. */
export async function addMaintenance(user: TestUser, vehicle: Vehicle, input: MaintenanceInput = {}): Promise<Transaction> {
  const { amount = 250, transaction_date: transactionDate = "2026-11-09", description = "Service", odometer_km: odometerKm } = input;

  const res = await request(app)
    .post("/api/transactions/data")
    .set(authHeader(user))
    .send({
      category_id: user.maintenanceCategoryId,
      description,
      amount,
      transaction_date: transactionDate,
      maintenance: { vehicle_id: Number(vehicle.id), ...(odometerKm === undefined ? {} : { odometer_km: odometerKm }) },
    });

  if (res.status !== 200) {
    throw new Error(`addMaintenance failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as Transaction;
}
