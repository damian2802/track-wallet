// backend\src\api\transactions\services\transactionServices.ts
import * as repo from "../repositories/transactionRepos.js";
import * as categoryService from "../../categories/services/categoryServices.js";
import * as vehicleService from "../../vehicles/services/vehicleServices.js";
import * as savingAccountService from "../../savingAccounts/services/savingAccountServices.js";
import { HttpError } from "../../../utils/httpError.js";
import {
  AddTransactionDto,
  DeleteTransactionResponse,
  GetTransactionsDto,
  GetTransactionsResponse,
  Transaction,
  UpdateTransactionDto,
} from "@project/shared-types/transactions";
import { FuelInfo, FuelPayload, MaintenanceInfo, MaintenancePayload } from "@project/shared-types/vehicles";
import { SavingInfo, SavingPayload } from "@project/shared-types/savingAccounts";

export const getTransactions = async (userId: string, dto: GetTransactionsDto): Promise<GetTransactionsResponse> => {
  if (dto.saving_account_id !== undefined) {
    await savingAccountService.getSavingAccountById(userId, dto.saving_account_id);
  }
  if (dto.vehicle_id !== undefined) {
    await vehicleService.getVehicleById(userId, dto.vehicle_id);
  }

  return repo.getTransactions(userId, dto);
};

export const getTransactionById = async (userId: string, id: number): Promise<Transaction> => {
  const result = await repo.getTransactionById(userId, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};

const FUEL_REQUIRED = "Fuel details are required for the Fuel category";
const FUEL_NOT_ALLOWED = "Fuel details are only for the Fuel category";

const SAVING_NOT_ALLOWED = "Account details are only for Saving categories";

const MAINTENANCE_REQUIRED = "Pick the car for a Car Maintenance transaction";
const MAINTENANCE_NOT_ALLOWED = "A car is only linked to Car Maintenance transactions";

// What kind of category a transaction is in (404 when it isn't the user's).
const categoryKind = async (userId: string, categoryId: number | null) => {
  if (categoryId === null) return { isFuel: false, isSaving: false, isMaintenance: false };

  const meta = await categoryService.getUserCategoryMeta(userId, categoryId);
  return {
    isFuel: meta.category_key === "FUEL",
    isSaving: meta.category_type === "SAVING",
    isMaintenance: meta.category_key === "MAINTENANCE",
  };
};

const UNLINKED_DEPOSIT: repo.SavingWrite = { account_id: null, is_withdrawal: false };

/**
 * Checks the saving account a transaction is linked to. `existing` is the
 * saving being edited (null for a new one): old transactions of an archived
 * account can still be edited, but no new ones linked to it.
 */
const prepareSaving = async (
  userId: string,
  saving: SavingPayload,
  existing: SavingInfo | null
): Promise<repo.SavingWrite> => {
  if (saving.account_id !== null) {
    const account = await savingAccountService.getSavingAccountById(userId, saving.account_id);
    if (account.archived && existing?.account_id !== account.id) {
      throw new HttpError(422, "This account is archived");
    }
  }

  return { account_id: saving.account_id, is_withdrawal: saving.is_withdrawal };
};

/**
 * Checks a fuel payload against the car and its previous fill, and returns
 * what to save. `existing` is the fuel log being edited (null for a new fill),
 * `before_id` the transaction being edited (null for a new one).
 */
const prepareFuel = async (
  userId: string,
  fuel: FuelPayload,
  transactionDate: string,
  beforeId: number | null,
  existing: FuelInfo | null
): Promise<repo.FuelWrite> => {
  const vehicle = await vehicleService.getVehicleById(userId, fuel.vehicle_id);

  // Old fills of an archived car can still be edited, but no new ones added.
  if (vehicle.archived && existing?.vehicle_id !== vehicle.id) {
    throw new HttpError(422, "This car is archived");
  }
  if (vehicle.tank_capacity_l !== null && fuel.liters > Number(vehicle.tank_capacity_l)) {
    throw new HttpError(400, `That's more than the ${vehicle.name} tank holds (${Number(vehicle.tank_capacity_l)} L)`);
  }

  let previous: repo.FuelWrite["previous"] = null;
  if (fuel.previous_trip_km !== undefined) {
    const prev = await vehicleService.getPreviousFill(userId, fuel.vehicle_id, transactionDate, beforeId);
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

/**
 * Checks the car of a Car Maintenance transaction. `existing` is the link
 * being edited (null for a new one): old maintenance of an archived car can
 * still be edited, but nothing new added to it.
 */
const prepareMaintenance = async (
  userId: string,
  maintenance: MaintenancePayload,
  existing: MaintenanceInfo | null
): Promise<repo.MaintenanceWrite> => {
  const vehicle = await vehicleService.getVehicleById(userId, maintenance.vehicle_id);
  if (vehicle.archived && existing?.vehicle_id !== vehicle.id) {
    throw new HttpError(422, "This car is archived");
  }

  // On edit, a missing odometer_km keeps the saved value.
  const keptKm = existing?.odometer_km == null ? null : Number(existing.odometer_km);
  return {
    vehicle_id: maintenance.vehicle_id,
    odometer_km: maintenance.odometer_km === undefined ? keptKm : maintenance.odometer_km,
  };
};

export const addTransaction = async (userId: string, dto: AddTransactionDto): Promise<Transaction> => {
  const { isFuel, isSaving, isMaintenance } = await categoryKind(userId, dto.category_id);
  if (isFuel && !dto.fuel) throw new HttpError(400, FUEL_REQUIRED);
  if (isMaintenance && !dto.maintenance) throw new HttpError(400, MAINTENANCE_REQUIRED);
  if (!isMaintenance && dto.maintenance) throw new HttpError(400, MAINTENANCE_NOT_ALLOWED);
  if (!isFuel && dto.fuel) throw new HttpError(400, FUEL_NOT_ALLOWED);
  if (!isSaving && dto.saving) throw new HttpError(400, SAVING_NOT_ALLOWED);

  const fuel = dto.fuel ? await prepareFuel(userId, dto.fuel, dto.transaction_date, null, null) : null;
  const saving = dto.saving ? await prepareSaving(userId, dto.saving, null) : UNLINKED_DEPOSIT;
  const maintenance = dto.maintenance ? await prepareMaintenance(userId, dto.maintenance, null) : null;
  const saved = await repo.addTransaction(userId, dto, fuel, saving, maintenance);

  return getTransactionById(userId, Number(saved.id));
};

export const updateTransaction = async (userId: string, dto: UpdateTransactionDto): Promise<Transaction> => {
  const existing = await getTransactionById(userId, dto.id);

  const categoryId = dto.category_id ?? (existing.category_id === null ? null : Number(existing.category_id));
  const { isFuel, isSaving, isMaintenance } = await categoryKind(userId, categoryId);

  if (!isFuel && dto.fuel) throw new HttpError(400, FUEL_NOT_ALLOWED);
  if (!isMaintenance && dto.maintenance) throw new HttpError(400, MAINTENANCE_NOT_ALLOWED);
  if (isMaintenance && !dto.maintenance && !existing.maintenance) throw new HttpError(400, MAINTENANCE_REQUIRED);
  if (isFuel && !dto.fuel && !existing.fuel) throw new HttpError(400, FUEL_REQUIRED);
  if (!isSaving && dto.saving) throw new HttpError(400, SAVING_NOT_ALLOWED);

  // Moving away from a Saving category clears the link; a new `saving` replaces it.
  let saving: repo.SavingWrite | null = null;
  if (!isSaving && existing.saving) {
    saving = UNLINKED_DEPOSIT;
  } else if (dto.saving) {
    saving = await prepareSaving(userId, dto.saving, existing.saving);
  }

  let fuelChange: repo.FuelChange = { type: "keep" };
  if (!isFuel && existing.fuel) {
    fuelChange = { type: "delete" };
  } else if (dto.fuel) {
    const date = dto.transaction_date ?? existing.transaction_date;
    fuelChange = { type: "upsert", fuel: await prepareFuel(userId, dto.fuel, date, dto.id, existing.fuel) };
  }

  let maintenanceChange: repo.MaintenanceChange = { type: "keep" };
  if (!isMaintenance && existing.maintenance) {
    maintenanceChange = { type: "delete" };
  } else if (dto.maintenance) {
    maintenanceChange = {
      type: "upsert",
      maintenance: await prepareMaintenance(userId, dto.maintenance, existing.maintenance),
    };
  }

  const saved = await repo.updateTransaction(userId, dto, fuelChange, saving, maintenanceChange);
  if (!saved) throw new HttpError(404, "Transaction not found");

  return getTransactionById(userId, Number(saved.id));
};

export const deleteTransaction = async (userId: string, id: number): Promise<DeleteTransactionResponse> => {
  const result = await repo.deleteTransaction(userId, id);
  if (!result) throw new HttpError(404, "Transaction not found");

  return result;
};
