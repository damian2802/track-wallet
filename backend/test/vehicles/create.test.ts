import { describe, expect, it } from "vitest";
import request from "supertest";
import { addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const postVehicle = (user: TestUser, body: object) =>
  request(app).post("/api/vehicles").set(authHeader(user)).send(body);

const NAME_MESSAGE = "Car name must be 1 to 50 characters";
const PLATE_MESSAGE = "Plate must be at most 15 characters";
const TANK_MESSAGE = "Tank size must be 1 to 200 L with at most 1 decimal";

describe("POST /api/vehicles", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).post("/api/vehicles").send({ name: "Axia", fuel_type: "PETROL" });

    expect(res.status).toBe(401);
  });

  it("creates a car and returns it in the same shape as the list", async () => {
    const user = await createUser();

    const res = await postVehicle(user, { name: "  Mazda ", plate: " WXY 1234 ", fuel_type: "PETROL", tank_capacity_l: 51 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      name: "Mazda",
      plate: "WXY 1234",
      fuel_type: "PETROL",
      tank_capacity_l: "51.0",
      archived: false,
      fuel_log_count: 0,
      maintenance_count: 0,
      last_fill: null,
    });

    const list = await request(app).get("/api/vehicles").set(authHeader(user));
    expect(list.body).toEqual([res.body]);
  });

  it("leaves plate and tank size empty when they aren't sent, or are blank / null", async () => {
    const user = await createUser();

    const withoutFields = await postVehicle(user, { name: "Axia", fuel_type: "DIESEL" });
    const blank = await postVehicle(user, { name: "Hilux", fuel_type: "DIESEL", plate: "  ", tank_capacity_l: null });

    expect(withoutFields.body).toMatchObject({ plate: null, tank_capacity_l: null, fuel_type: "DIESEL" });
    expect(blank.body).toMatchObject({ plate: null, tank_capacity_l: null });
  });

  it("returns 409 for a name the user already has, in any case", async () => {
    const user = await createUser();
    await addVehicle(user, { name: "Axia" });

    const res = await postVehicle(user, { name: "AXIA", fuel_type: "PETROL" });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message: "A car with this name already exists" });
  });

  it("allows the same name as another user's car", async () => {
    const userA = await createUser("A");
    const userB = await createUser("B");
    await addVehicle(userA, { name: "Axia" });

    const res = await postVehicle(userB, { name: "Axia", fuel_type: "PETROL" });

    expect(res.status).toBe(200);
  });

  it("accepts the edge values for name, plate and tank size", async () => {
    const user = await createUser();

    const res = await postVehicle(user, {
      name: "a".repeat(50),
      plate: "b".repeat(15),
      fuel_type: "PETROL",
      tank_capacity_l: 200,
    });
    const small = await postVehicle(user, { name: "Kancil", fuel_type: "PETROL", tank_capacity_l: 1 });
    const decimal = await postVehicle(user, { name: "Myvi", fuel_type: "PETROL", tank_capacity_l: 36.5 });

    expect(res.status).toBe(200);
    expect(small.body.tank_capacity_l).toBe("1.0");
    expect(decimal.body.tank_capacity_l).toBe("36.5");
  });

  it.each([
    ["a missing name", { name: undefined }, "Invalid car name"],
    ["a non-string name", { name: 5 }, "Invalid car name"],
    ["a blank name", { name: "   " }, NAME_MESSAGE],
    ["a 51-character name", { name: "a".repeat(51) }, NAME_MESSAGE],
    ["a non-string plate", { plate: 123 }, "Invalid plate"],
    ["a 16-character plate", { plate: "b".repeat(16) }, PLATE_MESSAGE],
    ["a missing fuel type", { fuel_type: undefined }, "Invalid fuel type"],
    ["an unknown fuel type", { fuel_type: "RON95" }, "Invalid fuel type"],
    ["a lowercase fuel type", { fuel_type: "petrol" }, "Invalid fuel type"],
    ["a zero tank size", { tank_capacity_l: 0 }, TANK_MESSAGE],
    ["a tank size above 200", { tank_capacity_l: 200.1 }, TANK_MESSAGE],
    ["a tank size with 2 decimals", { tank_capacity_l: 40.25 }, TANK_MESSAGE],
    ["a string tank size", { tank_capacity_l: "40" }, TANK_MESSAGE],
  ])("returns 400 for %s", async (_case, override, message) => {
    const user = await createUser();

    const res = await postVehicle(user, { name: "Axia", fuel_type: "PETROL", ...override });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
