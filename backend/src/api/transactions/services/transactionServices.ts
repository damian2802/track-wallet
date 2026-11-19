// backend\src\api\transactions\services\transactionServices.ts
import * as repo from "../repositories/transactionRepos.js";
import * as categoryService from "../../categories/services/categoryServices.js";
import * as vehicleService from "../../vehicles/services/vehicleServices.js";
import { HttpError } from "../../../utils/httpError.js";
import {
  AddUserTransactionsDto,
  DeleteUserTransactionsResponse,
  FuelInfo,
  FuelPayload,
  GetUserTransactionsDto,
  GetUserTransactionsResponse,
  Transaction,
  UpdateUserTransactionsDto,
} from "@project/shared-types";

export const getUserTransactions = async (user_id: string, dto: GetUserTransactionsDto): Promise<GetUserTransactionsResponse> =>
  repo.getUserTransactions(user_id, dto);

export const getUserTransactionById = async (user_id: string, id: number): Promise<Transaction> => {
  const result = await repo.getUserTransactionById(user_id, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};

const FUEL_REQUIRED = "Fuel details are required for the Fuel category";
const FUEL_NOT_ALLOWED = "Fuel details are only for the Fuel category";

const isFuelCategory = async (user_id: string, category_id: number) =>
  (await categoryService.getUserCategoryKey(user_id, category_id)) === "FUEL";

/**
 * Checks a fuel payload against the car and its previous fill, and returns
 * what to save. `existing` is the fuel log being edited (null for a new fill),
 * `before_id` the transaction being edited (null for a new one).
 */
const prepareFuel = async (
  user_id: string,
  fuel: FuelPayload,
  transaction_date: string,
  before_id: number | null,
  existing: FuelInfo | null
): Promise<repo.FuelWrite> => {
  const vehicle = await vehicleService.getVehicleById(user_id, fuel.vehicle_id);

  // Old fills of an archived car can still be edited, but no new ones added.
  if (vehicle.archived && existing?.vehicle_id !== vehicle.id) {
    throw new HttpError(422, "This car is archived");
  }
  if (vehicle.tank_capacity_l !== null && fuel.liters > Number(vehicle.tank_capacity_l)) {
    throw new HttpError(400, `That's more than the ${vehicle.name} tank holds (${Number(vehicle.tank_capacity_l)} L)`);
  }

  let previous: repo.FuelWrite["previous"] = null;
  if (fuel.previous_trip_km !== undefined) {
    const prev = await vehicleService.getPreviousFill(user_id, fuel.vehicle_id, transaction_date, before_id);
    if (!prev) throw new HttpError(409, "This car has no earlier fill");
    if (prev.trip_km !== null) throw new HttpError(409, "The last fill already has its km");
    previous = { transaction_id: prev.transaction_id, trip_km: fuel.previous_trip_km };
  }

  // On edit, a missing trip_km keeps the saved value.
  const keptKm = existing?.trip_km == null ? null : Number(existing.trip_km);

  return {
    vehicle_id: fuel.vehicle_id,
    liters: fuel.liters,
    is_full: fuel.is_full,
    trip_km: fuel.trip_km === undefined ? keptKm : fuel.trip_km,
    previous,
  };
};

export const addUserTransactions = async (user_id: string, dto: AddUserTransactionsDto): Promise<Transaction> => {
  const isFuel = await isFuelCategory(user_id, dto.category_id);
  if (isFuel && !dto.fuel) throw new HttpError(400, FUEL_REQUIRED);
  if (!isFuel && dto.fuel) throw new HttpError(400, FUEL_NOT_ALLOWED);

  const fuel = dto.fuel ? await prepareFuel(user_id, dto.fuel, dto.transaction_date, null, null) : null;
  const saved = await repo.addUserTransactions(user_id, dto, fuel);

  return getUserTransactionById(user_id, Number(saved.id));
};

export const updateUserTransactions = async (user_id: string, dto: UpdateUserTransactionsDto): Promise<Transaction> => {
  const existing = await getUserTransactionById(user_id, dto.id);

  const category_id = dto.category_id ?? (existing.category_id === null ? null : Number(existing.category_id));
  const isFuel = category_id !== null && (await isFuelCategory(user_id, category_id));

  if (!isFuel && dto.fuel) throw new HttpError(400, FUEL_NOT_ALLOWED);
  if (isFuel && !dto.fuel && !existing.fuel) throw new HttpError(400, FUEL_REQUIRED);

  let fuelChange: repo.FuelChange = { type: "keep" };
  if (!isFuel && existing.fuel) {
    fuelChange = { type: "delete" };
  } else if (dto.fuel) {
    const date = dto.transaction_date ?? existing.transaction_date;
    fuelChange = { type: "upsert", fuel: await prepareFuel(user_id, dto.fuel, date, dto.id, existing.fuel) };
  }

  const saved = await repo.updateUserTransactions(user_id, dto, fuelChange);
  if (!saved) throw new HttpError(404, "Transaction not found");

  return getUserTransactionById(user_id, Number(saved.id));
};

export const deleteUserTransactions = async (user_id: string, id: number): Promise<DeleteUserTransactionsResponse> => {
  const result = await repo.deleteUserTransactions(user_id, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};
