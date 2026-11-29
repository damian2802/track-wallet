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

export const getVehicles = async (user_id: string): Promise<Vehicle[]> =>
  repo.getVehicles(user_id);

export const getVehicleById = async (user_id: string, id: number): Promise<Vehicle> => {
  const result = await repo.getVehicleById(user_id, id);
  if (!result) throw new HttpError(404, "Car not found");

  return result;
};

const assertNameIsFree = async (user_id: string, name: string, exclude_id?: number) => {
  if (await repo.vehicleNameExists(user_id, name, exclude_id)) {
    throw new HttpError(409, "A car with this name already exists");
  }
};

export const addVehicle = async (user_id: string, dto: AddVehicleDto): Promise<Vehicle> => {
  await assertNameIsFree(user_id, dto.name);
  const saved = await repo.addVehicle(user_id, dto);

  return getVehicleById(user_id, Number(saved.id));
};

export const updateVehicle = async (user_id: string, dto: UpdateVehicleDto): Promise<Vehicle> => {
  await getVehicleById(user_id, dto.id);
  if (dto.name !== undefined) {
    await assertNameIsFree(user_id, dto.name, dto.id);
  }

  const saved = await repo.updateVehicle(user_id, dto);
  if (!saved) throw new HttpError(404, "Car not found");

  return getVehicleById(user_id, dto.id);
};

export const deleteVehicle = async (user_id: string, id: number): Promise<DeleteVehicleResponse> => {
  const existing = await getVehicleById(user_id, id);

  const fills = existing.fuel_log_count;
  const services = existing.maintenance_count;
  if (fills > 0 || services > 0) {
    const parts = [
      fills > 0 ? `${fills} ${fills === 1 ? "fuel fill" : "fuel fills"}` : null,
      services > 0 ? `${services} ${services === 1 ? "maintenance" : "maintenances"}` : null,
    ].filter(Boolean);
    throw new HttpError(409, `This car has ${parts.join(" and ")}. Archive it instead`);
  }

  const result = await repo.deleteVehicle(user_id, id);
  if (!result) throw new HttpError(404, "Car not found");

  return result;
};

// ---- used by transactions ----

// The fill just before (transaction_date, before_id) for the car.
export const getPreviousFill = async (
  user_id: string,
  vehicle_id: number,
  transaction_date: string,
  before_id: number | null
) => repo.getPreviousFill(user_id, vehicle_id, transaction_date, before_id);

export const getFuelStats = async (user_id: string, vehicle_id: number, month?: string): Promise<FuelStats> => {
  const vehicle = await getVehicleById(user_id, vehicle_id);
  const [fillRows, maintenance] = await Promise.all([
    repo.getFills(user_id, vehicle_id),
    repo.getMaintenanceRows(user_id, vehicle_id),
  ]);
  const capacity = vehicle.tank_capacity_l === null ? null : Number(vehicle.tank_capacity_l);

  return calculateFuelStats(fillRows.map(toFill), month, capacity, maintenance);
};

// All the user's cars together (no full-tank cost: tank sizes differ).
export const getAllFuelStats = async (user_id: string, month?: string): Promise<FuelStats> => {
  const [fillRows, maintenance] = await Promise.all([repo.getFills(user_id, null), repo.getMaintenanceRows(user_id, null)]);

  return calculateFuelStats(fillRows.map(toFill), month, null, maintenance);
};

export const getFuelLogs = async (
  user_id: string,
  vehicle_id: number,
  dto: GetFuelLogsDto
): Promise<GetFuelLogsResponse> => {
  await getVehicleById(user_id, vehicle_id);

  const [page, history] = await Promise.all([
    repo.getFuelLogs(user_id, vehicle_id, dto),
    repo.getFills(user_id, vehicle_id),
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
  user_id: string,
  vehicle_id: number,
  dto: GetFuelLogsDto
): Promise<GetMaintenanceLogsResponse> => {
  await getVehicleById(user_id, vehicle_id);
  return repo.getMaintenanceLogs(user_id, vehicle_id, dto);
};
