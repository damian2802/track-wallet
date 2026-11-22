import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetUserTransactionsResponse, Transaction } from "@project/shared-types/transactions";
import type { Vehicle } from "@project/shared-types/vehicles";
import { addMaintenance, addTransaction, addVehicle, app, authHeader, createUser, type TestUser } from "../helpers.js";

const post = (user: TestUser, body: object) => request(app).post("/api/transactions/data").set(authHeader(user)).send(body);
const put = (user: TestUser, id: string, body: object) =>
  request(app).put(`/api/transactions/data/${id}`).set(authHeader(user)).send(body);
const listRows = async (user: TestUser, query: Record<string, string> = {}) =>
  ((await request(app).get("/api/transactions/data").set(authHeader(user)).query(query)).body as GetUserTransactionsResponse).rows;
const carOf = async (user: TestUser, id: string) =>
  ((await request(app).get("/api/vehicles").set(authHeader(user))).body as Vehicle[]).find((v) => v.id === id);

describe("POST /api/transactions/data with maintenance", () => {
  it("saves the expense linked to the car, in the same shape as the list", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { name: "Axia" });

    const res = await post(user, {
      category_id: user.maintenanceCategoryId,
      description: "Service + oil",
      amount: 250,
      transaction_date: "2026-11-09",
      maintenance: { vehicle_id: Number(car.id), odometer_km: 45210.5 },
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      transaction_id: expect.any(String),
      category_id: user.maintenanceCategoryId,
      description: "Service + oil",
      amount: "250.00",
      transaction_date: expect.stringMatching(/^2026-11-09/),
      category_name: "Car Maintenance",
      category_type: "EXPENSE",
      fuel: null,
      maintenance: { vehicle_id: car.id, vehicle_name: "Axia", odometer_km: "45210.5" },
      saving: null,
      recurring_id: null,
    });
    expect(await listRows(user)).toEqual([res.body]);
    expect(await carOf(user, car.id)).toMatchObject({ maintenance_count: 1 });
  });

  it("saves without an odometer reading", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const saved = await addMaintenance(user, car);

    expect(saved.maintenance).toEqual({ vehicle_id: car.id, vehicle_name: "Axia", odometer_km: null });
  });

  it("still treats a renamed Car Maintenance category as maintenance", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await request(app)
      .put(`/api/categories/${user.maintenanceCategoryId}`)
      .set(authHeader(user))
      .send({ category_name: "Servicing" });

    const res = await post(user, { category_id: user.maintenanceCategoryId, description: "Tyres", amount: 400, transaction_date: "2026-11-09" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Pick the car for a Car Maintenance transaction" });
    expect((await addMaintenance(user, car)).category_name).toBe("Servicing");
  });

  it.each([
    ["no car for Car Maintenance", "maintenance", undefined, "Pick the car for a Car Maintenance transaction"],
    ["a car on another category", "expense", { vehicle_id: 1 }, "A car is only linked to Car Maintenance transactions"],
    ["maintenance that isn't an object", "maintenance", "Axia", "Invalid maintenance details"],
    ["a missing car id", "maintenance", { odometer_km: 100 }, "Invalid car"],
    ["a negative odometer", "maintenance", { vehicle_id: 1, odometer_km: -1 }, "Odometer must be 0 to 9999999.9 km with at most 1 decimal"],
    ["an odometer with 2 decimals", "maintenance", { vehicle_id: 1, odometer_km: 10.25 }, "Odometer must be 0 to 9999999.9 km with at most 1 decimal"],
  ])("returns 400 for %s", async (_case, category, maintenance, message) => {
    const user = await createUser();

    const res = await post(user, {
      category_id: category === "maintenance" ? user.maintenanceCategoryId : user.expenseCategoryId,
      description: "x",
      amount: 10,
      transaction_date: "2026-11-09",
      ...(maintenance === undefined ? {} : { maintenance }),
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });

  it("returns 404 for another user's car and saves nothing", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirs = await addVehicle(other);

    const res = await post(owner, {
      category_id: owner.maintenanceCategoryId,
      description: "Service",
      amount: 250,
      transaction_date: "2026-11-09",
      maintenance: { vehicle_id: Number(theirs.id) },
    });

    expect(res.status).toBe(404);
    expect(await listRows(owner)).toEqual([]);
  });

  it("returns 422 for an archived car", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await request(app).put(`/api/vehicles/${car.id}`).set(authHeader(user)).send({ archived: true });

    const res = await post(user, {
      category_id: user.maintenanceCategoryId,
      description: "Service",
      amount: 250,
      transaction_date: "2026-11-09",
      maintenance: { vehicle_id: Number(car.id) },
    });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ message: "This car is archived" });
  });
});

describe("PUT /api/transactions/data/:id with maintenance", () => {
  it("moves it to another car and keeps the km when it isn't sent", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const myvi = await addVehicle(user, { name: "Myvi" });
    const saved = await addMaintenance(user, axia, { odometer_km: 1000 });

    const res = await put(user, saved.transaction_id, { maintenance: { vehicle_id: Number(myvi.id) } });

    expect(res.status).toBe(200);
    expect((res.body as Transaction).maintenance).toEqual({ vehicle_id: myvi.id, vehicle_name: "Myvi", odometer_km: "1000.0" });
  });

  it("clears the km with null", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addMaintenance(user, car, { odometer_km: 1000 });

    const res = await put(user, saved.transaction_id, { maintenance: { vehicle_id: Number(car.id), odometer_km: null } });

    expect((res.body as Transaction).maintenance?.odometer_km).toBeNull();
  });

  it("keeps the link when only the amount changes", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addMaintenance(user, car, { odometer_km: 1000 });

    const res = await put(user, saved.transaction_id, { amount: 300 });

    expect(res.body).toEqual({ ...saved, amount: "300.00" });
  });

  it("drops the link when the transaction moves to another category", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addMaintenance(user, car);

    const res = await put(user, saved.transaction_id, { category_id: Number(user.expenseCategoryId) });

    expect((res.body as Transaction).maintenance).toBeNull();
    expect(await carOf(user, car.id)).toMatchObject({ maintenance_count: 0 });
  });

  it("needs a car when a transaction moves into Car Maintenance", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const lunch = await addTransaction(user);

    const without = await put(user, lunch.transaction_id, { category_id: Number(user.maintenanceCategoryId) });
    const withCar = await put(user, lunch.transaction_id, {
      category_id: Number(user.maintenanceCategoryId),
      maintenance: { vehicle_id: Number(car.id) },
    });

    expect(without.status).toBe(400);
    expect(without.body).toEqual({ message: "Pick the car for a Car Maintenance transaction" });
    expect((withCar.body as Transaction).maintenance).toMatchObject({ vehicle_id: car.id });
  });

  it("lets an archived car's old maintenance be edited", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addMaintenance(user, car);
    await request(app).put(`/api/vehicles/${car.id}`).set(authHeader(user)).send({ archived: true });

    const res = await put(user, saved.transaction_id, { maintenance: { vehicle_id: Number(car.id), odometer_km: 5 } });

    expect(res.status).toBe(200);
  });
});

describe("maintenance and the rest of the transactions", () => {
  it("deleting the transaction removes its link to the car", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const saved = await addMaintenance(user, car);

    await request(app).delete(`/api/transactions/data/${saved.transaction_id}`).set(authHeader(user));

    expect(await carOf(user, car.id)).toMatchObject({ maintenance_count: 0 });
  });

  it("the car filter keeps the car's maintenance as well as its fuel", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const myvi = await addVehicle(user, { name: "Myvi" });
    await addMaintenance(user, axia, { description: "Axia service", transaction_date: "2026-11-02" });
    await addMaintenance(user, myvi, { description: "Myvi service", transaction_date: "2026-11-03" });
    await addTransaction(user, { description: "Lunch" });

    const rows = await listRows(user, { vehicle_id: axia.id });

    expect(rows.map((t) => t.description)).toEqual(["Axia service"]);
  });
});
