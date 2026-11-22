import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetMaintenanceLogsResponse, FuelStats } from "@project/shared-types/vehicles";
import { addFill, addMaintenance, addVehicle, app, authHeader, createUser, type TestUser } from "../helpers.js";

const getLogs = (user: TestUser, id: string, query: Record<string, string | number> = {}) =>
  request(app).get(`/api/vehicles/${id}/maintenance-logs`).set(authHeader(user)).query(query);
const getStats = (user: TestUser, id: string | null, query: Record<string, string> = {}) =>
  request(app)
    .get(id === null ? "/api/vehicles/fuel-stats" : `/api/vehicles/${id}/fuel-stats`)
    .set(authHeader(user))
    .query(query);

describe("GET /api/vehicles/:id/maintenance-logs", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/vehicles/1/maintenance-logs");

    expect(res.status).toBe(401);
  });

  it("lists the car's maintenance newest first", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const other = await addVehicle(user, { name: "Myvi" });
    const older = await addMaintenance(user, car, { description: "Tyres", amount: 400, transaction_date: "2026-05-01" });
    const newer = await addMaintenance(user, car, { description: "Service", amount: 250, transaction_date: "2026-11-09", odometer_km: 45210 });
    await addMaintenance(user, other, { description: "Myvi service" });

    const res = await getLogs(user, car.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      rows: [
        { transaction_id: newer.transaction_id, transaction_date: expect.stringMatching(/^2026-11-09/), description: "Service", amount: "250.00", odometer_km: "45210.0" },
        { transaction_id: older.transaction_id, transaction_date: expect.stringMatching(/^2026-05-01/), description: "Tyres", amount: "400.00", odometer_km: null },
      ],
      nextCursor: null,
    });
  });

  it("pages through every row once", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    for (let month = 1; month <= 5; month++) {
      await addMaintenance(user, car, { description: `M${month}`, transaction_date: `2026-0${month}-10` });
    }

    const seen: string[] = [];
    let cursor: GetMaintenanceLogsResponse["nextCursor"] = null;
    do {
      const res = await getLogs(user, car.id, { limit: 2, ...(cursor ?? {}) });
      const body = res.body as GetMaintenanceLogsResponse;
      seen.push(...body.rows.map((r) => r.description));
      cursor = body.nextCursor;
    } while (cursor);

    expect(seen).toEqual(["M5", "M4", "M3", "M2", "M1"]);
  });

  it("returns 404 for another user's car", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const theirs = await addVehicle(other);

    const res = await getLogs(owner, theirs.id);

    expect(res.status).toBe(404);
  });

  it.each([
    ["a zero car id", "0", {}, "Invalid car id"],
    ["a cursor without its date", "1", { last_id: 5 }, "last_id and last_transaction_date must be sent together"],
  ])("returns 400 for %s", async (_case, id, query, message) => {
    const user = await createUser();

    const res = await getLogs(user, id, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});

describe("maintenance in the car stats", () => {
  it("adds maintenance cost, the last service and fuel + maintenance per km", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-11-01", amount: 100, liters: 50, trip_km: 500 });
    await addMaintenance(user, car, { amount: 150, transaction_date: "2026-11-05", odometer_km: 45000 });
    await addMaintenance(user, car, { amount: 50, transaction_date: "2026-11-20" });
    await addMaintenance(user, car, { amount: 999, transaction_date: "2026-10-01" });

    const month = await getStats(user, car.id, { month: "2026-11" });

    expect(month.body).toMatchObject({
      maintenance_count: 2,
      maintenance_cost: 200,
      last_maintenance_date: "2026-11-20",
      last_maintenance_km: null,
      // (100 fuel + 200 maintenance) / 500 km
      total_rm_per_km: 0.6,
    } satisfies Partial<FuelStats>);
    expect((await getStats(user, car.id)).body).toMatchObject({ maintenance_count: 3, maintenance_cost: 1199 });
  });

  it("builds fuel + maintenance per km on the same fuel basis as rm_per_km", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    // One full-to-full segment: 400 km on the RM 60 second fill. The first fill's
    // RM 100 is fuel from before tracking, so it isn't in the per km figures.
    await addFill(user, car, { transaction_date: "2026-11-01", amount: 100, liters: 50, is_full: true, trip_km: 400 });
    await addFill(user, car, { transaction_date: "2026-11-10", amount: 60, liters: 30, is_full: true });

    const before = await getStats(user, car.id);
    await addMaintenance(user, car, { amount: 200, transaction_date: "2026-11-12" });
    const after = await getStats(user, car.id);

    expect(before.body).toMatchObject({ rm_per_km: 0.15, total_rm_per_km: 0.15 });
    // 0.15 fuel + RM 200 / 400 km
    expect(after.body).toMatchObject({ rm_per_km: 0.15, total_rm_per_km: 0.65 });
  });

  it("has no fuel + maintenance per km when maintenance has no km to spread over", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-10-01", amount: 100, liters: 50, is_full: true, trip_km: 400 });
    await addFill(user, car, { transaction_date: "2026-11-01", amount: 60, liters: 30, is_full: true });
    await addMaintenance(user, car, { amount: 200, transaction_date: "2026-11-12" });

    // November: the segment ends here (rm_per_km known) but no fill has km.
    const res = await getStats(user, car.id, { month: "2026-11" });

    expect(res.body).toMatchObject({ total_km: 0, rm_per_km: 0.15, maintenance_cost: 200, total_rm_per_km: null });
  });

  it("totals every car's maintenance for all cars", async () => {
    const user = await createUser();
    const axia = await addVehicle(user, { name: "Axia" });
    const myvi = await addVehicle(user, { name: "Myvi" });
    await addMaintenance(user, axia, { amount: 100 });
    await addMaintenance(user, myvi, { amount: 300 });

    const res = await getStats(user, null);

    expect(res.body).toMatchObject({ maintenance_count: 2, maintenance_cost: 400, total_rm_per_km: null });
  });

  it("only counts the signed-in user's maintenance", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    await addMaintenance(other, await addVehicle(other), { amount: 500 });
    await addVehicle(owner);

    const res = await getStats(owner, null);

    expect(res.body).toMatchObject({ maintenance_count: 0, maintenance_cost: 0 });
  });
});

describe("DELETE /api/vehicles/:id with maintenance", () => {
  it("refuses to delete a car that has maintenance", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addMaintenance(user, car);

    const res = await request(app).delete(`/api/vehicles/${car.id}`).set(authHeader(user));

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "This car has 1 maintenance. Archive it instead" });
  });

  it("names fills and maintenance together", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car);
    await addMaintenance(user, car);
    await addMaintenance(user, car);

    const res = await request(app).delete(`/api/vehicles/${car.id}`).set(authHeader(user));

    expect(res.body).toEqual({ message: "This car has 1 fuel fill and 2 maintenances. Archive it instead" });
  });
});
