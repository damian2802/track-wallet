import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse, Transaction } from "@project/shared-types/transactions";
import type { Vehicle } from "@project/shared-types/vehicles";
import { addFill, addTransaction, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const postTransaction = (user: TestUser, body: object) =>
  request(app).post("/api/transactions/data").set(authHeader(user)).send(body);
const putTransaction = (user: TestUser, id: string, body: object) =>
  request(app).put(`/api/transactions/data/${id}`).set(authHeader(user)).send(body);
const listTransactions = async (user: TestUser) =>
  ((await request(app).get("/api/transactions/data").set(authHeader(user))).body as GetUserTransactionsResponse).rows;
const getVehicle = async (user: TestUser, id: string) =>
  ((await request(app).get("/api/vehicles").set(authHeader(user))).body as Vehicle[]).find((v) => v.id === id);
const fuelOf = async (user: TestUser, transaction_id: string) =>
  (await listTransactions(user)).find((t) => t.transaction_id === transaction_id)?.fuel;

const fillBody = (user: TestUser, car: Vehicle, fuel: object = {}, override: object = {}) => ({
  category_id: user.fuelCategoryId,
  description: "Petrol",
  amount: 41.75,
  transaction_date: "2026-11-09",
  fuel: { vehicle_id: Number(car.id), liters: 25.501, is_full: true, ...fuel },
  ...override,
});

const LITERS_MESSAGE = "Liters must be a positive number with at most 3 decimals";
const KM_MESSAGE = "Km must be 0 to 5000 with at most 1 decimal";
const PREVIOUS_KM_MESSAGE = "Km on the last fill must be 0 to 5000 with at most 1 decimal";

describe("POST /api/transactions/data with fuel", () => {
  it("saves the expense and the fill together, in the same shape as the list", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { name: "Axia" });

    const res = await postTransaction(user, fillBody(user, car));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: expect.any(String),
      category_id: user.fuelCategoryId,
      description: "Petrol",
      amount: "41.75",
      transaction_date: expect.stringMatching(/^2026-11-09/),
      category_name: "Fuel",
      category_type: "EXPENSE",
      fuel: {
        vehicle_id: car.id,
        vehicle_name: "Axia",
        liters: "25.501",
        is_full: true,
        trip_km: null,
      },
      saving: null,
      maintenance: null,
      recurring_id: null,
    });
    expect(await listTransactions(user)).toEqual([res.body]);
  });

  it("saves trip_km when it's sent", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const res = await postTransaction(user, fillBody(user, car, { trip_km: 342.5, is_full: false }));

    expect(res.body.fuel).toMatchObject({ trip_km: "342.5", is_full: false });
  });

  it("counts as an expense on the dashboard", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { amount: 50 });

    const res = await request(app).get("/api/dashboard").set(authHeader(user));

    expect(res.body).toMatchObject({ total_expense: 50, total_balance: -50 });
  });

  it("writes previous_trip_km onto the car's previous fill", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const previous = await addFill(user, car, { transaction_date: "2026-11-01" });

    const res = await postTransaction(user, fillBody(user, car, { previous_trip_km: 330 }));

    expect(res.status).toBe(200);
    expect(res.body.fuel.trip_km).toBeNull();
    expect(await fuelOf(user, previous.transaction_id)).toMatchObject({ trip_km: "330.0" });
  });

  it("picks the previous fill by date, not by when it was entered", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const october = await addFill(user, car, { transaction_date: "2026-10-23" });
    const later = await addFill(user, car, { transaction_date: "2026-11-09", trip_km: 120 });

    // Back-filling a fill from 2026-11-01: its previous fill is the October one.
    const res = await postTransaction(
      user,
      fillBody(user, car, { previous_trip_km: 250 }, { transaction_date: "2026-11-01" })
    );

    expect(res.status).toBe(200);
    expect(await fuelOf(user, october.transaction_id)).toMatchObject({ trip_km: "250.0" });
    expect(await fuelOf(user, later.transaction_id)).toMatchObject({ trip_km: "120.0" });
  });

  it("only looks at the same car's fills for previous_trip_km", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const mazda = await addVehicle(user, { name: "Mazda" });
    const axiaFill = await addFill(user, axia, { transaction_date: "2026-11-01" });
    const mazdaFill = await addFill(user, mazda, { transaction_date: "2026-11-05" });

    await postTransaction(user, fillBody(user, axia, { previous_trip_km: 300 }));

    expect(await fuelOf(user, axiaFill.transaction_id)).toMatchObject({ trip_km: "300.0" });
    expect(await fuelOf(user, mazdaFill.transaction_id)).toMatchObject({ trip_km: null });
  });

  it("returns 409 and saves nothing when the previous fill already has its km", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const previous = await addFill(user, car, { transaction_date: "2026-11-01", trip_km: 300 });

    const res = await postTransaction(user, fillBody(user, car, { previous_trip_km: 999 }));

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "The last fill already has its km" });
    const rows = await listTransactions(user);
    expect(rows).toHaveLength(1);
    expect(rows[0].fuel).toMatchObject({ trip_km: "300.0" });
    expect(rows[0].transaction_id).toBe(previous.transaction_id);
  });

  it("returns 409 for previous_trip_km on the car's first fill", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const res = await postTransaction(user, fillBody(user, car, { previous_trip_km: 100 }));

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "This car has no earlier fill" });
    expect(await listTransactions(user)).toEqual([]);
  });

  it("rejects liters above the car's tank size, but accepts a full tank", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { name: "Mazda", tank_capacity_l: 40 });

    const tooMuch = await postTransaction(user, fillBody(user, car, { liters: 40.001 }));
    const full = await postTransaction(user, fillBody(user, car, { liters: 40 }));

    expect(tooMuch.status).toBe(400);
    expect(tooMuch.body).toEqual({ message: "That's more than the Mazda tank holds (40 L)" });
    expect(full.status).toBe(200);
  });

  it("returns 400 when the Fuel category is sent without fuel details", async () => {
    const user = await createUser();

    const res = await postTransaction(user, {
      category_id: user.fuelCategoryId,
      description: "Petrol",
      amount: 50,
      transaction_date: "2026-11-09",
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Fuel details are required for the Fuel category" });
  });

  it("returns 400 when fuel details are sent for another category", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const res = await postTransaction(user, fillBody(user, car, {}, { category_id: user.expenseCategoryId }));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Fuel details are only for the Fuel category" });
    expect(await listTransactions(user)).toEqual([]);
  });

  it("still treats a renamed Fuel category as Fuel", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await request(app).put(`/api/categories/${user.fuelCategoryId}`).set(authHeader(user)).send({ category_name: "Petrol" });

    const res = await postTransaction(user, fillBody(user, car));

    expect(res.status).toBe(200);
    expect(res.body.category_name).toBe("Petrol");
  });

  it("returns 422 for an archived car", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await request(app).put(`/api/vehicles/${car.id}`).set(authHeader(user)).send({ archived: true });

    const res = await postTransaction(user, fillBody(user, car));

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "This car is archived" });
  });

  it("returns 404 for another user's car", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const car = await addVehicle(owner);

    const res = await postTransaction(other, fillBody(other, car));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
    expect(await listTransactions(other)).toEqual([]);
    expect((await getVehicle(owner, car.id))?.fuel_log_count).toBe(0);
  });

  it("returns 404 for a car that doesn't exist", async () => {
    const user = await createUser();

    const res = await postTransaction(user, {
      ...fillBody(user, { id: "999999" } as Vehicle),
    });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
  });

  it("accepts the edge values for liters and km", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-11-01" });

    const res = await postTransaction(user, fillBody(user, car, { liters: 999.999, trip_km: 0, previous_trip_km: 5000 }));

    expect(res.status).toBe(200);
    expect(res.body.fuel).toMatchObject({ liters: "999.999", trip_km: "0.0" });
  });

  it.each([
    ["fuel that isn't an object", "petrol", "Invalid fuel details"],
    ["fuel as an array", [], "Invalid fuel details"],
    ["fuel as null", null, "Invalid fuel details"],
    ["a missing car", { vehicle_id: undefined }, "Invalid car"],
    ["a string car id", { vehicle_id: "1" }, "Invalid car"],
    ["a zero car id", { vehicle_id: 0 }, "Invalid car"],
    ["missing liters", { liters: undefined }, LITERS_MESSAGE],
    ["zero liters", { liters: 0 }, LITERS_MESSAGE],
    ["negative liters", { liters: -1 }, LITERS_MESSAGE],
    ["liters with 4 decimals", { liters: 25.1234 }, LITERS_MESSAGE],
    ["liters too large for the column", { liters: 1000 }, LITERS_MESSAGE],
    ["string liters", { liters: "25" }, LITERS_MESSAGE],
    ["a missing is_full", { is_full: undefined }, "is_full must be true or false"],
    ["a string is_full", { is_full: "true" }, "is_full must be true or false"],
    ["negative trip km", { trip_km: -1 }, KM_MESSAGE],
    ["trip km above 5000", { trip_km: 5000.1 }, KM_MESSAGE],
    ["trip km with 2 decimals", { trip_km: 12.34 }, KM_MESSAGE],
    ["a null previous km", { previous_trip_km: null }, PREVIOUS_KM_MESSAGE],
    ["previous km above 5000", { previous_trip_km: 5001 }, PREVIOUS_KM_MESSAGE],
  ])("returns 400 for %s", async (_case, fuel, message) => {
    const user = await createUser();
    const car = await addVehicle(user);
    const base = fillBody(user, car);
    const body = {
      ...base,
      fuel: fuel !== null && typeof fuel === "object" && !Array.isArray(fuel) ? { ...base.fuel, ...fuel } : fuel,
    };

    const res = await postTransaction(user, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});

describe("PUT /api/transactions/data/:id with fuel", () => {
  it("updates the fill and returns it in the list shape", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const mazda = await addVehicle(user, { name: "Mazda" });
    const fill = await addFill(user, axia);

    const res = await putTransaction(user, fill.transaction_id, {
      amount: 49.41,
      fuel: { vehicle_id: Number(mazda.id), liters: 24.825, is_full: false, trip_km: 342.5 },
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: fill.transaction_id,
      category_id: user.fuelCategoryId,
      description: "Petrol",
      amount: "49.41",
      transaction_date: expect.stringMatching(/^2026-11-09/),
      category_name: "Fuel",
      category_type: "EXPENSE",
      fuel: { vehicle_id: mazda.id, vehicle_name: "Mazda", liters: "24.825", is_full: false, trip_km: "342.5" },
      saving: null,
      maintenance: null,
      recurring_id: null,
    });
    expect(await listTransactions(user)).toEqual([res.body]);
  });

  it("keeps the fill when only other fields change", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const fill = await addFill(user, car, { trip_km: 300 });

    const res = await putTransaction(user, fill.transaction_id, { description: "Shell" });

    expect(res.body.description).toBe("Shell");
    expect(res.body.fuel).toEqual(fill.fuel);
  });

  it("keeps trip_km when it isn't sent, and clears it with null", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const fill = await addFill(user, car, { trip_km: 300 });

    const kept = await putTransaction(user, fill.transaction_id, {
      fuel: { vehicle_id: Number(car.id), liters: 20, is_full: true },
    });
    const cleared = await putTransaction(user, fill.transaction_id, {
      fuel: { vehicle_id: Number(car.id), liters: 20, is_full: true, trip_km: null },
    });

    expect(kept.body.fuel).toMatchObject({ liters: "20.000", trip_km: "300.0" });
    expect(cleared.body.fuel).toMatchObject({ trip_km: null });
  });

  it("deletes the fill when the category moves away from Fuel", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const fill = await addFill(user, car);

    const res = await putTransaction(user, fill.transaction_id, { category_id: user.expenseCategoryId });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ category_name: "Food & Drinks", fuel: null });
    expect((await getVehicle(user, car.id))?.fuel_log_count).toBe(0);
  });

  it("turns a transaction into a fill when it moves to Fuel with fuel details", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addTransaction(user, { description: "Petrol 25.501l" });

    const res = await putTransaction(user, saved.transaction_id, {
      category_id: user.fuelCategoryId,
      fuel: { vehicle_id: Number(car.id), liters: 25.501, is_full: true },
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ category_name: "Fuel", fuel: { liters: "25.501", trip_km: null } });
  });

  it("returns 400 and changes nothing when moving to Fuel without fuel details", async () => {
    const user = await createUser();
    const saved = await addTransaction(user);

    const res = await putTransaction(user, saved.transaction_id, { category_id: user.fuelCategoryId });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Fuel details are required for the Fuel category" });
    expect(await listTransactions(user)).toEqual([saved]);
  });

  it("returns 400 when fuel details are sent for a non-fuel transaction", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addTransaction(user);

    const res = await putTransaction(user, saved.transaction_id, {
      fuel: { vehicle_id: Number(car.id), liters: 20, is_full: true },
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Fuel details are only for the Fuel category" });
  });

  it("allows editing an old fill of an archived car, but not moving a fill to an archived car", async () => {
    const user = await createUser();
    const old = await addVehicle(user, { name: "Old" });
    const current = await addVehicle(user, { name: "Current" });
    const oldFill = await addFill(user, old);
    const currentFill = await addFill(user, current);
    await request(app).put(`/api/vehicles/${old.id}`).set(authHeader(user)).send({ archived: true });

    const edit = await putTransaction(user, oldFill.transaction_id, {
      fuel: { vehicle_id: Number(old.id), liters: 30, is_full: true },
    });
    const move = await putTransaction(user, currentFill.transaction_id, {
      fuel: { vehicle_id: Number(old.id), liters: 30, is_full: true },
    });

    expect(edit.status).toBe(200);
    expect(move.status).toBe(422);
    expect(move.body).toEqual({ message: "This car is archived" });
  });

  it("writes previous_trip_km onto the fill before the edited one", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const first = await addFill(user, car, { transaction_date: "2026-11-01" });
    const second = await addFill(user, car, { transaction_date: "2026-11-09" });

    const res = await putTransaction(user, second.transaction_id, {
      fuel: { vehicle_id: Number(car.id), liters: 25, is_full: true, previous_trip_km: 280 },
    });

    expect(res.status).toBe(200);
    expect(await fuelOf(user, first.transaction_id)).toMatchObject({ trip_km: "280.0" });
    expect(res.body.fuel.trip_km).toBeNull();
  });

  it("checks the tank size on update", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { name: "Mazda", tank_capacity_l: 40 });
    const fill = await addFill(user, car);

    const res = await putTransaction(user, fill.transaction_id, {
      fuel: { vehicle_id: Number(car.id), liters: 45, is_full: true },
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "That's more than the Mazda tank holds (40 L)" });
    expect(await fuelOf(user, fill.transaction_id)).toEqual(fill.fuel);
  });

  it("returns 404 for another user's car, and leaves the fill alone", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirCar = await addVehicle(other);
    const car = await addVehicle(owner);
    const fill = await addFill(owner, car);

    const res = await putTransaction(owner, fill.transaction_id, {
      fuel: { vehicle_id: Number(theirCar.id), liters: 20, is_full: true },
    });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
    expect(await fuelOf(owner, fill.transaction_id)).toEqual(fill.fuel);
  });

  it.each([
    ["invalid fuel details", { fuel: "x" }, "Invalid fuel details"],
    ["zero liters", { fuel: { vehicle_id: 1, liters: 0, is_full: true } }, LITERS_MESSAGE],
  ])("returns 400 for %s", async (_case, body, message) => {
    const user = await createUser();

    const res = await putTransaction(user, "1", body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});

describe("DELETE /api/transactions/data/:id with fuel", () => {
  it("deletes the fill with the transaction", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const fill: Transaction = await addFill(user, car);

    const res = await request(app).delete(`/api/transactions/data/${fill.transaction_id}`).set(authHeader(user));

    expect(res.status).toBe(200);
    expect(await getVehicle(user, car.id)).toMatchObject({ fuel_log_count: 0, last_fill: null });
  });
});
