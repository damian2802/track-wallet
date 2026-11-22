// backend\src\api\vehicles\controllers\vehicleControllers.ts
import { Request, Response } from "express";
import * as service from "../services/vehicleServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  AddVehicleDto,
  FUEL_TYPES,
  FuelType,
  GetFuelLogsDto,
  TANK_CAPACITY_MAX_L,
  TANK_CAPACITY_MIN_L,
  UpdateVehicleDto,
  VEHICLE_NAME_MAX_LENGTH,
  VEHICLE_PLATE_MAX_LENGTH,
} from "@project/shared-types/vehicles";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;
const isValidDate = (s: unknown) => typeof s === "string" && !Number.isNaN(Date.parse(s));
const isFuelType = (v: unknown): v is FuelType =>
  typeof v === "string" && (FUEL_TYPES as readonly string[]).includes(v);
const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

// True when n has at most `decimals` decimal places (tolerates float noise like 25.501 * 1000).
const hasMaxDecimals = (n: number, decimals: number) => {
  const scaled = n * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

const NAME_MESSAGE = `Car name must be 1 to ${VEHICLE_NAME_MAX_LENGTH} characters`;
const PLATE_MESSAGE = `Plate must be at most ${VEHICLE_PLATE_MAX_LENGTH} characters`;
const TANK_MESSAGE = `Tank size must be ${TANK_CAPACITY_MIN_L} to ${TANK_CAPACITY_MAX_L} L with at most 1 decimal`;

type Parsed<T> = { value: T } | { error: string };

const parseName = (v: unknown): Parsed<string> => {
  if (typeof v !== "string") return { error: "Invalid car name" };
  const trimmed = v.trim();
  if (trimmed.length === 0 || trimmed.length > VEHICLE_NAME_MAX_LENGTH) return { error: NAME_MESSAGE };
  return { value: trimmed };
};

// null or an empty string clears the plate.
const parsePlate = (v: unknown): Parsed<string | null> => {
  if (v === null) return { value: null };
  if (typeof v !== "string") return { error: "Invalid plate" };
  const trimmed = v.trim();
  if (trimmed.length > VEHICLE_PLATE_MAX_LENGTH) return { error: PLATE_MESSAGE };
  return { value: trimmed === "" ? null : trimmed };
};

const parseTank = (v: unknown): Parsed<number | null> => {
  if (v === null) return { value: null };
  if (
    typeof v !== "number" ||
    !Number.isFinite(v) ||
    v < TANK_CAPACITY_MIN_L ||
    v > TANK_CAPACITY_MAX_L ||
    !hasMaxDecimals(v, 1)
  ) {
    return { error: TANK_MESSAGE };
  }
  return { value: v };
};

const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};

export const getVehicles = async (req: Request, res: Response) => {
  const user_id = req.user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  try {
    const result = await service.getVehicles(user_id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getVehicles", "Failed to get cars");
  }
};

export const addVehicle = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { name, plate, fuel_type, tank_capacity_l } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }

  const parsedName = parseName(name);
  if ("error" in parsedName) return res.status(400).json({ message: parsedName.error });

  const parsedPlate = plate === undefined ? { value: null } : parsePlate(plate);
  if ("error" in parsedPlate) return res.status(400).json({ message: parsedPlate.error });

  if (!isFuelType(fuel_type)) {
    return res.status(400).json({ message: "Invalid fuel type" });
  }

  const parsedTank = tank_capacity_l === undefined ? { value: null } : parseTank(tank_capacity_l);
  if ("error" in parsedTank) return res.status(400).json({ message: parsedTank.error });

  const dto: AddVehicleDto = {
    name: parsedName.value,
    plate: parsedPlate.value,
    fuel_type,
    tank_capacity_l: parsedTank.value,
  };

  try {
    const result = await service.addVehicle(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "addVehicle", "Failed to add car");
  }
};

export const updateVehicle = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const { name, plate, fuel_type, tank_capacity_l, archived } = req.body ?? {};

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid car id" });
  }
  if ([name, plate, fuel_type, tank_capacity_l, archived].every((v) => v === undefined)) {
    return res.status(400).json({ message: "Nothing to update" });
  }

  const dto: UpdateVehicleDto = { id };

  if (name !== undefined) {
    const parsed = parseName(name);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.name = parsed.value;
  }
  if (plate !== undefined) {
    const parsed = parsePlate(plate);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.plate = parsed.value;
  }
  if (fuel_type !== undefined) {
    if (!isFuelType(fuel_type)) return res.status(400).json({ message: "Invalid fuel type" });
    dto.fuel_type = fuel_type;
  }
  if (tank_capacity_l !== undefined) {
    const parsed = parseTank(tank_capacity_l);
    if ("error" in parsed) return res.status(400).json({ message: parsed.error });
    dto.tank_capacity_l = parsed.value;
  }
  if (archived !== undefined) {
    if (typeof archived !== "boolean") return res.status(400).json({ message: "archived must be true or false" });
    dto.archived = archived;
  }

  try {
    const result = await service.updateVehicle(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "updateVehicle", "Failed to update car");
  }
};

export const deleteVehicle = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid car id" });
  }

  try {
    const result = await service.deleteVehicle(user_id, id);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "deleteVehicle", "Failed to delete car");
  }
};

export const getFuelStats = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const id = Number(req.params.id);
  const month = req.query.month;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (!isPositiveInt(id)) {
    return res.status(400).json({ message: "Invalid car id" });
  }
  if (month !== undefined && !isMonth(month)) {
    return res.status(400).json({ message: "Invalid month, use YYYY-MM" });
  }

  try {
    const result = await service.getFuelStats(user_id, id, month);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getFuelStats", "Failed to get fuel stats");
  }
};

export const getAllFuelStats = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const month = req.query.month;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (month !== undefined && !isMonth(month)) {
    return res.status(400).json({ message: "Invalid month, use YYYY-MM" });
  }

  try {
    const result = await service.getAllFuelStats(user_id, month);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getAllFuelStats", "Failed to get fuel stats");
  }
};

// The car id and cursor of a fill or maintenance history request.
const parseLogsQuery = (req: Request): { id: number; dto: GetFuelLogsDto } | { error: string } => {
  const id = Number(req.params.id);
  const { limit: rawLimit, last_id: rawLastId, last_transaction_date } = req.query;

  if (!isPositiveInt(id)) return { error: "Invalid car id" };

  const limit = rawLimit === undefined ? DEFAULT_LIMIT : Number(rawLimit);
  if (!isPositiveInt(limit)) return { error: "Invalid limit" };

  if ((rawLastId === undefined) !== (last_transaction_date === undefined)) {
    return { error: "last_id and last_transaction_date must be sent together" };
  }

  const last_id = rawLastId === undefined ? undefined : Number(rawLastId);
  if (last_id !== undefined && !isPositiveInt(last_id)) return { error: "Invalid last_id" };
  if (last_transaction_date !== undefined && !isValidDate(last_transaction_date)) {
    return { error: "Invalid last_transaction_date" };
  }

  return {
    id,
    dto: {
      last_id,
      last_transaction_date: last_transaction_date as string | undefined,
      limit: Math.min(limit, MAX_LIMIT),
    },
  };
};

export const getFuelLogs = async (req: Request, res: Response) => {
  const user_id = req.user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  const parsed = parseLogsQuery(req);
  if ("error" in parsed) return res.status(400).json({ message: parsed.error });

  try {
    const result = await service.getFuelLogs(user_id, parsed.id, parsed.dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getFuelLogs", "Failed to get fuel fills");
  }
};

export const getMaintenanceLogs = async (req: Request, res: Response) => {
  const user_id = req.user?.id;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  const parsed = parseLogsQuery(req);
  if ("error" in parsed) return res.status(400).json({ message: parsed.error });

  try {
    const result = await service.getMaintenanceLogs(user_id, parsed.id, parsed.dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getMaintenanceLogs", "Failed to get maintenance");
  }
};
