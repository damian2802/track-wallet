import { describe, expect, it } from "vitest";
import request from "supertest";
import type { Vehicle } from "@project/shared-types/vehicles";
import { addFill, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const getVehicles = (user: TestUser) => request(app).get("/api/vehicles").set(authHeader(user));

describe("GET /api/vehicles", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/api/vehicles");

    expect(res.status).toBe(401);
  });

  it("returns an empty list for a new user", async () => {
    const user = await createUser();

    const res = await getVehicles(user);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("sorts by name (any case) with archived cars last", async () => {
    const user = await createUser();
    const zebra = await addVehicle(user, { name: "zebra" });
    const old = await addVehicle(user, { name: "Aardvark" });
    await addVehicle(user, { name: "Mazda" });
    await request(app).put(`/api/vehicles/${old.id}`).set(authHeader(user)).send({ archived: true });

    const res = await getVehicles(user);

    expect((res.body as Vehicle[]).map((v) => v.name)).toEqual(["Mazda", "zebra", "Aardvark"]);
    expect((res.body as Vehicle[]).find((v) => v.id === zebra.id)?.archived).toBe(false);
  });

  it("counts the car's fills and returns its newest fill (by date, then id)", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car, { transaction_date: "2026-11-01", trip_km: 300 });
    await addFill(user, car, { transaction_date: "2026-11-09", liters: 20.5 });
    const newest = await addFill(user, car, { transaction_date: "2026-11-09", liters: 10.125 });
    await addFill(user, car, { transaction_date: "2026-10-20", trip_km: 250 });

    const res = await getVehicles(user);

    expect(res.body).toEqual([
      {
        id: car.id,
        name: "Axia",
        plate: null,
        fuel_type: "PETROL",
        tank_capacity_l: null,
        archived: false,
        fuel_log_count: 4,
        maintenance_count: 0,
        last_fill: {
          transaction_id: newest.transaction_id,
          transaction_date: "2026-11-09T00:00:00.000Z",
          liters: "10.125",
          trip_km: null,
        },
      },
    ]);
    expect(newest.transaction_date).toBe("2026-11-09T00:00:00.000Z");
  });

  it("only returns the signed-in user's cars", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addVehicle(userA, { name: "Only A" });
    const mine = await addVehicle(userB, { name: "Mine" });

    const res = await getVehicles(userB);

    expect(res.body).toEqual([mine]);
  });
});
