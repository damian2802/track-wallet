import { describe, expect, it } from "vitest";
import request from "supertest";
import { addFill, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const putVehicle = (user: TestUser, id: string, body: object) =>
  request(app).put(`/api/vehicles/${id}`).set(authHeader(user)).send(body);

describe("PUT /api/vehicles/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).put("/api/vehicles/1").send({ name: "X" });

    expect(res.status).toBe(401);
  });

  it("updates every field and returns the car in the list shape", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await addFill(user, car);

    const res = await putVehicle(user, car.id, {
      name: " Axia SE ",
      plate: "ABC 1",
      fuel_type: "DIESEL",
      tank_capacity_l: 33,
      archived: true,
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: car.id,
      name: "Axia SE",
      plate: "ABC 1",
      fuel_type: "DIESEL",
      tank_capacity_l: "33.0",
      archived: true,
      fuel_log_count: 1,
      maintenance_count: 0,
      last_fill: expect.objectContaining({ liters: "25.000" }),
    });

    const list = await request(app).get("/api/vehicles").set(authHeader(user));
    expect(list.body).toEqual([res.body]);
  });

  it("only changes the fields that were sent, and clears plate and tank size with null", async () => {
    const user = await createUser();
    const car = await addVehicle(user, { plate: "ABC 1", tank_capacity_l: 33 });

    const renamed = await putVehicle(user, car.id, { name: "Little one" });
    const cleared = await putVehicle(user, car.id, { plate: null, tank_capacity_l: null });

    expect(renamed.body).toMatchObject({ name: "Little one", plate: "ABC 1", tank_capacity_l: "33.0" });
    expect(cleared.body).toMatchObject({ name: "Little one", plate: null, tank_capacity_l: null });
  });

  it("can unarchive a car", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    await putVehicle(user, car.id, { archived: true });

    const res = await putVehicle(user, car.id, { archived: false });

    expect(res.body.archived).toBe(false);
  });

  it("returns 409 when renaming to another car's name, but allows keeping its own name in a new case", async () => {
    const user = await createUser();
    await addVehicle(user, { name: "Mazda" });
    const car = await addVehicle(user, { name: "Axia" });

    const clash = await putVehicle(user, car.id, { name: "mazda" });
    const ownName = await putVehicle(user, car.id, { name: "AXIA" });

    expect(clash.status).toBe(409);
    expect(clash.body).toEqual({ message: "A car with this name already exists" });
    expect(ownName.status).toBe(200);
    expect(ownName.body.name).toBe("AXIA");
  });

  it("returns 404 and leaves the car alone when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const car = await addVehicle(owner);

    const res = await putVehicle(other, car.id, { name: "Stolen" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
    const list = await request(app).get("/api/vehicles").set(authHeader(owner));
    expect(list.body).toEqual([car]);
  });

  it("returns 404 for a car that doesn't exist", async () => {
    const user = await createUser();

    const res = await putVehicle(user, "999999", { name: "X" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
  });

  it.each([
    ["a zero id", "0", { name: "X" }, "Invalid car id"],
    ["a non-numeric id", "abc", { name: "X" }, "Invalid car id"],
    ["an empty body", "1", {}, "Nothing to update"],
    ["a blank name", "1", { name: " " }, "Car name must be 1 to 50 characters"],
    ["a non-string name", "1", { name: 1 }, "Invalid car name"],
    ["a long plate", "1", { plate: "x".repeat(16) }, "Plate must be at most 15 characters"],
    ["an unknown fuel type", "1", { fuel_type: "EV" }, "Invalid fuel type"],
    ["a tank size above 200", "1", { tank_capacity_l: 201 }, "Tank size must be 1 to 200 L with at most 1 decimal"],
    ["a non-boolean archived", "1", { archived: "yes" }, "archived must be true or false"],
  ])("returns 400 for %s", async (_case, id, body, message) => {
    const user = await createUser();

    const res = await putVehicle(user, id, body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message });
  });
});
