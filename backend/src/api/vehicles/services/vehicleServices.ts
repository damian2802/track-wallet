// backend\src\api\vehicles\services\vehicleServices.ts
import * as repo from "../repositories/vehicleRepos.js";
import { HttpError } from "../../../utils/httpError.js";
import { round } from "../../../utils/math.js";
import { calculateFuelStats, fullToFullSegments, toFill } from "../utils/fuelStats.js";
import {
  AddVehicleDto,
  DeleteVehicleResponse,
  FuelLog,
  FuelStats,
  GetFuelLogsDto,
  GetFuelLogsResponse,
  GetMaintenanceLogsResponse,
  UpdateVehicleDto,
  Vehicle,
} from "@project/shared-types/vehicles";

export const getVehicles = async (userId: string): Promise<Vehicle[]> =>
  repo.getVehicles(userId);

export const getVehicleById = async (userId: string, id: number): Promise<Vehicle> => {
  const result = await repo.getVehicleById(userId, id);
  if (!result) throw new HttpError(404, "Car not found");

  return result;
};

const assertNameIsFree = async (userId: string, name: string, excludeId?: number) => {
  if (await repo.vehicleNameExists(userId, name, excludeId)) {
    throw new HttpError(409, "A car with this name already exists");
  }
};

export const addVehicle = async (userId: string, dto: AddVehicleDto): Promise<Vehicle> => {
  await assertNameIsFree(userId, dto.name);
  const saved = await repo.addVehicle(userId, dto);

  return getVehicleById(userId, Number(saved.id));
};

export const updateVehicle = async (userId: string, dto: UpdateVehicleDto): Promise<Vehicle> => {
  await getVehicleById(userId, dto.id);
  if (dto.name !== undefined) {
    await assertNameIsFree(userId, dto.name, dto.id);
  }

  const saved = await repo.updateVehicle(userId, dto);
  if (!saved) throw new HttpError(404, "Car not found");

  return getVehicleById(userId, dto.id);
};

export const deleteVehicle = async (userId: string, id: number): Promise<DeleteVehicleResponse> => {
  const existing = await getVehicleById(userId, id);

  const fills = existing.fuel_log_count;
  const services = existing.maintenance_count;
  if (fills > 0 || services > 0) {
    const parts = [
      fills > 0 ? `${fills} ${fills === 1 ? "fuel fill" : "fuel fills"}` : null,
      services > 0 ? `${services} ${services === 1 ? "maintenance" : "maintenances"}` : null,
    ].filter(Boolean);
    throw new HttpError(409, `This car has ${parts.join(" and ")}. Archive it instead`);
  }

  const result = await repo.deleteVehicle(userId, id);
  if (!result) throw new HttpError(404, "Car not found");

  return result;
};

// ---- used by transactions ----

// The fill just before (transaction_date, before_id) for the car.
export const getPreviousFill = async (
  userId: string,
  vehicleId: number,
  transactionDate: string,
  beforeId: number | null
) => repo.getPreviousFill(userId, vehicleId, transactionDate, beforeId);

export const getFuelStats = async (userId: string, vehicleId: number, month?: string): Promise<FuelStats> => {
  const vehicle = await getVehicleById(userId, vehicleId);
  const [fillRows, maintenance] = await Promise.all([
    repo.getFills(userId, vehicleId),
    repo.getMaintenanceRows(userId, vehicleId),
  ]);
  const capacity = vehicle.tank_capacity_l === null ? null : Number(vehicle.tank_capacity_l);

  return calculateFuelStats(fillRows.map(toFill), month, capacity, maintenance);
};

// All the user's cars together (no full-tank cost: tank sizes differ).
export const getAllFuelStats = async (userId: string, month?: string): Promise<FuelStats> => {
  const [fillRows, maintenance] = await Promise.all([repo.getFills(userId, null), repo.getMaintenanceRows(userId, null)]);

  return calculateFuelStats(fillRows.map(toFill), month, null, maintenance);
};

export const getFuelLogs = async (
  userId: string,
  vehicleId: number,
  dto: GetFuelLogsDto
): Promise<GetFuelLogsResponse> => {
  await getVehicleById(userId, vehicleId);

  const [page, history] = await Promise.all([
    repo.getFuelLogs(userId, vehicleId, dto),
    repo.getFills(userId, vehicleId),
  ]);
  const segments = fullToFullSegments(history.map(toFill));

  const rows: FuelLog[] = page.rows.map((row) => {
    const segment = segments.get(String(row.transaction_id));
    return {
      ...row,
      rm_per_l: round(Number(row.amount) / Number(row.liters), 3),
      km_per_l: segment ? round(segment.km / segment.liters, 2) : null,
      rm_per_km: segment && segment.km > 0 ? round(segment.cost / segment.km, 3) : null,
    };
  });

  return { rows, nextCursor: page.nextCursor };
};

export const getMaintenanceLogs = async (
  userId: string,
  vehicleId: number,
  dto: GetFuelLogsDto
): Promise<GetMaintenanceLogsResponse> => {
  await getVehicleById(userId, vehicleId);
  return repo.getMaintenanceLogs(userId, vehicleId, dto);
};
