import { describe, expect, it } from "vitest";
import request from "supertest";
import type { FuelStats, Vehicle } from "@project/shared-types/vehicles";
import { addFill, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const getStats = (user: TestUser, id: string, query: object = {}) =>
  request(app).get(`/api/vehicles/${id}/fuel-stats`).set(authHeader(user)).query(query);
const getAllStats = (user: TestUser, query: object = {}) =>
  request(app).get("/api/vehicles/fuel-stats").set(authHeader(user)).query(query);

/**
 * A car with four fills (trip_km = km driven until the next fill):
 *   F1 2026-10-01 full      30 L  RM 60.00  300 km
 *   F2 2026-10-10 full      20 L  RM 40.00  250 km   ends F1→F2: 300 km / 20 L = 15 km/L, RM 40 / 300 km
 *   F3 2026-10-20 not full  10 L  RM 20.00  100 km
 *   F4 2026-11-01 full      15 L  RM 30.60  (none)   ends F2→F4: 350 km / 25 L = 14 km/L, RM 50.60 / 350 km
 */
const addHistory = async (user: TestUser, car: Vehicle) => {
  await addFill(user, car, { transaction_date: "2026-10-01", liters: 30, amount: 60, is_full: true, trip_km: 300 });
  await addFill(user, car, { transaction_date: "2026-10-10", liters: 20, amount: 40, is_full: true, trip_km: 250 });
  await addFill(user, car, { transaction_date: "2026-10-20", liters: 10, amount: 20, is_full: false, trip_km: 100 });
  await addFill(user, car, { transaction_date: "2026-11-01", liters: 15, amount: 30.6, is_full: true });
};

const EMPTY: FuelStats = {
  fill_count: 0,
  total_liters: 0,
  total_cost: 0,
  total_km: 0,
  avg_km_per_l: null,
  km_per_l_is_approx: false,
  rm_per_km: null,
  avg_rm_per_l: null,
  last_rm_per_l: null,
  full_tank_cost: null,
  maintenance_count: 0,
  maintenance_cost: 0,
  last_maintenance_date: null,
  last_maintenance_km: null,
  total_rm_per_km: null,
};

describe("GET /api/vehicles/:id/fuel-stats", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/vehicles/1/fuel-stats");

    expect(res.status).toBe(401);
  });

  it("returns empty stats for a car without fills", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { tank_capacity_l: 40 });

    const res = await getStats(user, car.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(EMPTY);
  });

  it("works out all-time stats with the full-to-full method", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { tank_capacity_l: 40 });
    await addHistory(user, car);

    const res = await getStats(user, car.id);

    expect(res.body).toEqual({
      fill_count: 4,
      total_liters: 75,
      total_cost: 150.6,
      total_km: 650,
      avg_km_per_l: 14.44, // 650 km / 45 L over both segments
      km_per_l_is_approx: false,
      rm_per_km: 0.139, // RM 90.60 / 650 km
      avg_rm_per_l: 2.008, // RM 150.60 / 75 L
      last_rm_per_l: 2.04, // F4: RM 30.60 / 15 L
      full_tank_cost: 81.6, // 40 L x 2.04
      maintenance_count: 0,
      maintenance_cost: 0,
      last_maintenance_date: null,
      last_maintenance_km: null,
      total_rm_per_km: 0.139, // no maintenance: same as rm_per_km
    });
  });

  it("uses the fills and segments of the chosen month", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { tank_capacity_l: 40 });
    await addHistory(user, car);

    const october = await getStats(user, car.id, { month: "2026-10" });
    const november = await getStats(user, car.id, { month: "2026-11" });
    const december = await getStats(user, car.id, { month: "2026-12" });

    expect(october.body).toEqual({
      fill_count: 3,
      total_liters: 60,
      total_cost: 120,
      total_km: 650,
      avg_km_per_l: 15,
      km_per_l_is_approx: false,
      rm_per_km: 0.133,
      avg_rm_per_l: 2,
      last_rm_per_l: 2,
      full_tank_cost: 80,
      maintenance_count: 0,
      maintenance_cost: 0,
      last_maintenance_date: null,
      last_maintenance_km: null,
      total_rm_per_km: 0.133,
    });
    expect(november.body).toEqual({
      fill_count: 1,
      total_liters: 15,
      total_cost: 30.6,
      total_km: 0,
      avg_km_per_l: 14,
      km_per_l_is_approx: false,
      rm_per_km: 0.145,
      avg_rm_per_l: 2.04,
      last_rm_per_l: 2.04,
      full_tank_cost: 81.6,
      maintenance_count: 0,
      maintenance_cost: 0,
      last_maintenance_date: null,
      last_maintenance_km: null,
      total_rm_per_km: 0.145,
    });
    expect(december.body).toEqual(EMPTY);
  });

  it("falls back to an approximate km/L with fewer than two full fills", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-10-01", liters: 30, amount: 60, is_full: true, trip_km: 300 });
    await addFill(user, car, { transaction_date: "2026-10-10", liters: 10, amount: 20, is_full: false });

    const res = await getStats(user, car.id);

    expect(res.body).toMatchObject({
      avg_km_per_l: 10, // 300 km / 30 L of the fill that has km
      km_per_l_is_approx: true,
      rm_per_km: 0.2,
      full_tank_cost: null,
    });
  });

  it("skips a full-to-full segment with a fill that has no km", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-10-01", liters: 30, amount: 60, is_full: true });
    await addFill(user, car, { transaction_date: "2026-10-10", liters: 20, amount: 40, is_full: true });

    const res = await getStats(user, car.id);

    expect(res.body).toMatchObject({ total_km: 0, avg_km_per_l: null, km_per_l_is_approx: false, rm_per_km: null });
  });

  it("returns 404 for another user's car", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const car = await addVehicle(owner);

    const res = await getStats(other, car.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
  });

  it("returns 404 for a car that doesn't exist", async () => {
    const user = await createUser();

    const res = await getStats(user, "999999");

    expect(res.status).toBe(404);
  });

  it.each([
    ["a zero id", "0", {}, "Invalid car id"],
    ["a full date as month", "1", { month: "2026-11-01" }, "Invalid month, use YYYY-MM"],
    ["month 13", "1", { month: "2026-13" }, "Invalid month, use YYYY-MM"],
    ["a text month", "1", { month: "november" }, "Invalid month, use YYYY-MM"],
  ])("returns 400 for %s", async (_case, id, query, message) => {
    const user = await createUser();

    const res = await getStats(user, id, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});

describe("GET /api/vehicles/fuel-stats", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/vehicles/fuel-stats");

    expect(res.status).toBe(401);
  });

  it("combines every car's fills, keeping segments per car, with no full-tank cost", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia", tank_capacity_l: 33 });
    const mazda = await addVehicle(user, { name: "Mazda", tank_capacity_l: 51 });
    await addHistory(user, axia);
    // Mazda: one segment of 200 km / 20 L, ending in October.
    await addFill(user, mazda, { transaction_date: "2026-10-05", liters: 40, amount: 80, is_full: true, trip_km: 200 });
    await addFill(user, mazda, { transaction_date: "2026-10-15", liters: 20, amount: 40, is_full: true });

    const all = await getAllStats(user);
    const october = await getAllStats(user, { month: "2026-10" });

    expect(all.body).toEqual({
      fill_count: 6,
      total_liters: 135,
      total_cost: 270.6,
      total_km: 850,
      avg_km_per_l: 13.08, // (650 + 200) km / (45 + 20) L
      km_per_l_is_approx: false,
      rm_per_km: 0.154, // (90.60 + 40) / 850
      avg_rm_per_l: 2.004,
      last_rm_per_l: 2.04, // the newest fill of any car (Axia F4)
      full_tank_cost: null,
      maintenance_count: 0,
      maintenance_cost: 0,
      last_maintenance_date: null,
      last_maintenance_km: null,
      total_rm_per_km: 0.154,
    });
    expect(october.body).toMatchObject({ fill_count: 5, avg_km_per_l: 12.5, rm_per_km: 0.16 }); // 500 km / 40 L
  });

  it("only includes the signed-in user's fills", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addFill(userA, await addVehicle(userA));

    const res = await getAllStats(userB);

    expect(res.body).toEqual(EMPTY);
  });

  it("returns 400 for an invalid month", async () => {
    const user = await createUser();

    const res = await getAllStats(user, { month: "2026-1" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid month, use YYYY-MM" });
  });
});
