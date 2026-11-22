import { describe, expect, it } from "vitest";
import request from "supertest";
import type { GetFuelLogsResponse } from "@project/shared-types/vehicles";
import { addFill, addTransaction, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const getPage = (user: TestUser, id: string, query: object = {}) =>
  request(app).get(`/api/vehicles/${id}/fuel-logs`).set(authHeader(user)).query(query);

describe("GET /api/vehicles/:id/fuel-logs", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/vehicles/1/fuel-logs");

    expect(res.status).toBe(401);
  });

  it("returns an empty first page for a car without fills", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const res = await getPage(user, car.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ rows: [], nextCursor: null });
  });

  it("lists the car's fills newest first, with km/L and RM/km where a full-to-full segment ends", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const other = await addVehicle(user, { name: "Mazda" });
    const f1 = await addFill(user, car, { transaction_date: "2026-10-01", liters: 30, amount: 60, trip_km: 300 });
    const f2 = await addFill(user, car, { transaction_date: "2026-10-10", liters: 20, amount: 40, trip_km: 250, description: "Shell" });
    const f3 = await addFill(user, car, { transaction_date: "2026-10-20", liters: 10, amount: 20, trip_km: 100, is_full: false });
    const f4 = await addFill(user, car, { transaction_date: "2026-11-01", liters: 15, amount: 30.6 });
    await addFill(user, other);
    await addTransaction(user);

    const res = await getPage(user, car.id);

    expect(res.body).toEqual({
      rows: [
        {
          transaction_id: f4.transaction_id,
          transaction_date: expect.stringMatching(/^2026-11-01/),
          description: "Petrol",
          amount: "30.60",
          liters: "15.000",
          is_full: true,
          trip_km: null,
          rm_per_l: 2.04,
          km_per_l: 14,
          rm_per_km: 0.145,
        },
        {
          transaction_id: f3.transaction_id,
          transaction_date: expect.stringMatching(/^2026-10-20/),
          description: "Petrol",
          amount: "20.00",
          liters: "10.000",
          is_full: false,
          trip_km: "100.0",
          rm_per_l: 2,
          km_per_l: null,
          rm_per_km: null,
        },
        {
          transaction_id: f2.transaction_id,
          transaction_date: expect.stringMatching(/^2026-10-10/),
          description: "Shell",
          amount: "40.00",
          liters: "20.000",
          is_full: true,
          trip_km: "250.0",
          rm_per_l: 2,
          km_per_l: 15,
          rm_per_km: 0.133,
        },
        {
          transaction_id: f1.transaction_id,
          transaction_date: expect.stringMatching(/^2026-10-01/),
          description: "Petrol",
          amount: "60.00",
          liters: "30.000",
          is_full: true,
          trip_km: "300.0",
          rm_per_l: 2,
          km_per_l: null,
          rm_per_km: null,
        },
      ],
      nextCursor: null,
    });
  });

  it("pages through every fill exactly once, newest id first on the same day", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const a = await addFill(user, car, { transaction_date: "2026-11-01" });
    const b = await addFill(user, car, { transaction_date: "2026-11-01" });
    const c = await addFill(user, car, { transaction_date: "2026-11-02" });

    const first = await getPage(user, car.id, { limit: 2 });
    const second = await getPage(user, car.id, { limit: 2, ...first.body.nextCursor });

    const page1 = first.body as GetFuelLogsResponse;
    const page2 = second.body as GetFuelLogsResponse;
    expect(page1.rows.map((r) => r.transaction_id)).toEqual([c.transaction_id, b.transaction_id]);
    expect(page1.nextCursor).toEqual({
      last_id: b.transaction_id,
      last_transaction_date: expect.stringMatching(/^2026-11-01/),
    });
    expect(page2.rows.map((r) => r.transaction_id)).toEqual([a.transaction_id]);
    expect(page2.nextCursor).toBeNull();
  });

  it("returns a null nextCursor when the last page is exactly full", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car);
    await addFill(user, car);

    const res = await getPage(user, car.id, { limit: 2 });

    expect(res.body.rows).toHaveLength(2);
    expect(res.body.nextCursor).toBeNull();
  });

  it("returns 404 for another user's car", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const car = await addVehicle(owner);
    await addFill(owner, car);

    const res = await getPage(other, car.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
  });

  it.each([
    ["a zero id", "0", {}, "Invalid car id"],
    ["a zero limit", "1", { limit: 0 }, "Invalid limit"],
    ["a text limit", "1", { limit: "ten" }, "Invalid limit"],
    ["last_id without a date", "1", { last_id: 5 }, "last_id and last_transaction_date must be sent together"],
    ["a date without last_id", "1", { last_transaction_date: "2026-11-01" }, "last_id and last_transaction_date must be sent together"],
    ["an invalid last_id", "1", { last_id: -1, last_transaction_date: "2026-11-01" }, "Invalid last_id"],
    ["an invalid date", "1", { last_id: 1, last_transaction_date: "nope" }, "Invalid last_transaction_date"],
  ])("returns 400 for %s", async (_case, id, query, message) => {
    const user = await createUser();

    const res = await getPage(user, id, query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
