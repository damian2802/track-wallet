// backend\src\api\vehicles\schemas\vehicleSchemas.ts
import { z } from "zod";
import {
  FUEL_TYPES,
  TANK_CAPACITY_MAX_L,
  TANK_CAPACITY_MIN_L,
  VEHICLE_NAME_MAX_LENGTH,
  VEHICLE_PLATE_MAX_LENGTH,
} from "@project/shared-types/vehicles";
import {
  dateString,
  hasAnyField,
  id,
  inRange,
  number,
  pageLimit,
  sentTogether,
  trimmedName,
} from "../../../utils/validation.js";

const NAME_MESSAGE = `Car name must be 1 to ${VEHICLE_NAME_MAX_LENGTH} characters`;
const PLATE_MESSAGE = `Plate must be at most ${VEHICLE_PLATE_MAX_LENGTH} characters`;
const TANK_MESSAGE = `Tank size must be ${TANK_CAPACITY_MIN_L} to ${TANK_CAPACITY_MAX_L} L with at most 1 decimal`;

const vehicleName = trimmedName("Invalid car name", NAME_MESSAGE, VEHICLE_NAME_MAX_LENGTH);
// null or an empty string clears the plate.
const plate = z
  .string("Invalid plate")
  .trim()
  .max(VEHICLE_PLATE_MAX_LENGTH, PLATE_MESSAGE)
  .transform((p) => (p === "" ? null : p))
  .nullable();
const fuelType = z.enum(FUEL_TYPES, "Invalid fuel type");
const tankCapacity = number(TANK_MESSAGE, inRange(TANK_CAPACITY_MIN_L, TANK_CAPACITY_MAX_L, 1)).nullable();

export const vehicleIdSchema = id("Invalid car id");

export const addVehicleSchema = z.object({
  name: vehicleName,
  plate: plate.default(null),
  fuel_type: fuelType,
  tank_capacity_l: tankCapacity.default(null),
});

export const updateVehicleSchema = z
  .object({
    name: vehicleName.optional(),
    plate: plate.optional(),
    fuel_type: fuelType.optional(),
    tank_capacity_l: tankCapacity.optional(),
    archived: z.boolean("archived must be true or false").optional(),
  })
  .refine(hasAnyField, "Nothing to update");

export const fuelStatsQuerySchema = z.object({
  month: z
    .string("Invalid month, use YYYY-MM")
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Invalid month, use YYYY-MM")
    .optional(),
});

// The cursor of a fill or maintenance history request.
export const logsQuerySchema = z
  .object({
    limit: pageLimit(),
    last_id: id("Invalid last_id").optional(),
    last_transaction_date: dateString("Invalid last_transaction_date").optional(),
  })
  .refine(
    (q) => sentTogether(q.last_id, q.last_transaction_date),
    "last_id and last_transaction_date must be sent together",
  );
