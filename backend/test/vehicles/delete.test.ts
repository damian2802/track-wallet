import { describe, expect, it } from "vitest";
import request from "supertest";
import { addFill, addVehicle, app, authHeader, createUser, TestUser } from "../helpers.js";

const deleteVehicle = (user: TestUser, id: string) =>
  request(app).delete(`/api/vehicles/${id}`).set(authHeader(user));
const listVehicles = (user: TestUser) => request(app).get("/api/vehicles").set(authHeader(user));

describe("DELETE /api/vehicles/:id", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).delete("/api/vehicles/1");

    expect(res.status).toBe(401);
  });

  it("deletes a car without fills and returns its id", async () => {
    const user = await createUser();
    const car = await addVehicle(user);

    const res = await deleteVehicle(user, car.id);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ vehicle_id: car.id });
    expect((await listVehicles(user)).body).toEqual([]);
  });

  it.each([
    [1, "This car has 1 fuel fill. Archive it instead"],
    [2, "This car has 2 fuel fills. Archive it instead"],
  ])("returns 409 and keeps a car with %i fill(s)", async (fills, message) => {
    const user = await createUser();
    const car = await addVehicle(user);
    for (let i = 0; i < fills; i++) await addFill(user, car);

    const res = await deleteVehicle(user, car.id);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ message });
    expect((await listVehicles(user)).body).toHaveLength(1);
  });

  it("can delete the car once its fuel transactions are deleted", async () => {
    const user = await createUser();
    const car = await addVehicle(user);
    const fill = await addFill(user, car);
    await request(app).delete(`/api/transactions/data/${fill.transaction_id}`).set(authHeader(user));

    const res = await deleteVehicle(user, car.id);

    expect(res.status).toBe(200);
  });

  it("returns 404 and keeps the car when it belongs to another user", async () => {
    const owner = await createUser("Owner");
    const other = await createUser("Other");
    const car = await addVehicle(owner);

    const res = await deleteVehicle(other, car.id);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
    expect((await listVehicles(owner)).body).toEqual([car]);
  });

  it("returns 404 for a car that doesn't exist", async () => {
    const user = await createUser();

    const res = await deleteVehicle(user, "999999");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Car not found" });
  });

  it.each([
    ["a zero id", "0"],
    ["a non-numeric id", "abc"],
  ])("returns 400 for %s", async (_case, id) => {
    const user = await createUser();

    const res = await deleteVehicle(user, id);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid car id" });
  });
});
