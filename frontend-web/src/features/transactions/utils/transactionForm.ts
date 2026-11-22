import type { AddUserTransactionsDto, Transaction } from "@project/shared-types/transactions";
import type { FuelPayload, MaintenancePayload } from "@project/shared-types/vehicles";
import type { SavingPayload } from "@project/shared-types/savingAccounts";
import type { FuelFormView } from "./fuelForm";
import type { MaintenanceFormView } from "./maintenanceForm";
import type { SavingFormView } from "./savingForm";

// UI-only shape for the add/edit forms (string-based, as the inputs produce).
// The fuel fields are only used when the Fuel category is picked.
export interface TransactionFormValues {
  category_id: string; // "" until a category is picked
  description: string;
  amount: string;
  transaction_date: string;
  vehicle_id: string; // "" until a car is picked (auto-picked when there's one)
  liters: string;
  is_full: boolean;
  trip_km: string; // edit only: km driven from this fill to the next
  previous_trip_km: string; // add only: km since the car's last fill
  // Only used when a Saving category is picked.
  direction: "DEPOSIT" | "WITHDRAW";
  saving_account_id: string; // "" = not linked to an account
  // Only used when the Car Maintenance category is picked.
  maintenance_vehicle_id: string; // "" until a car is picked (auto-picked when there's one)
  odometer_km: string; // "" = not typed in
}

const today = () => new Date().toISOString().slice(0, 10);

export const emptyTransactionForm = (): TransactionFormValues => ({
  category_id: "",
  description: "",
  amount: "",
  transaction_date: today(),
  vehicle_id: "",
  liters: "",
  // Usually filled to full.
  is_full: true,
  trip_km: "",
  previous_trip_km: "",
  direction: "DEPOSIT",
  saving_account_id: "",
  maintenance_vehicle_id: "",
  odometer_km: "",
});

export const valuesFromTransaction = (t: Transaction): TransactionFormValues => ({
  category_id: t.category_id,
  description: t.description,
  amount: t.amount,
  transaction_date: t.transaction_date.slice(0, 10),
  vehicle_id: t.fuel?.vehicle_id ?? "",
  liters: t.fuel ? String(Number(t.fuel.liters)) : "",
  is_full: t.fuel?.is_full ?? true,
  trip_km: t.fuel?.trip_km == null ? "" : String(Number(t.fuel.trip_km)),
  previous_trip_km: "",
  direction: t.saving?.is_withdrawal ? "WITHDRAW" : "DEPOSIT",
  saving_account_id: t.saving?.account_id ?? "",
  maintenance_vehicle_id: t.maintenance?.vehicle_id ?? "",
  odometer_km: t.maintenance?.odometer_km == null ? "" : String(Number(t.maintenance.odometer_km)),
});

const isKm = (s: string) => s !== "" && Number.isFinite(Number(s)) && Number(s) >= 0;

// Returns an error message, or null when valid.
export const validateTransactionForm = (
  v: TransactionFormValues,
  fuel: FuelFormView,
  saving: SavingFormView,
  maintenance: MaintenanceFormView
): string | null => {
  if (v.category_id === "") return "Please select a category";
  if (!v.amount || Number(v.amount) <= 0) return "Please enter a valid amount";

  if (saving.isSaving && v.direction === "WITHDRAW" && v.saving_account_id === "") {
    return "Pick the account the money came out of";
  }

  if (fuel.isFuel) {
    if (fuel.noVehicles) return "Add a car on the Vehicles page first";
    if (fuel.vehicleId === "") return "Please pick a car";
    if (!v.liters || !(Number(v.liters) > 0)) return "Please enter the liters";
    if (fuel.previousKmLabel && v.previous_trip_km !== "" && !isKm(v.previous_trip_km)) {
      return "Km since the last fill must be 0 or more";
    }
    if (fuel.showTripKm && v.trip_km !== "" && !isKm(v.trip_km)) return "Km must be 0 or more";
  }

  if (maintenance.isMaintenance) {
    if (maintenance.noVehicles) return "Add a car on the Vehicles page first";
    if (maintenance.vehicleId === "") return "Please pick the car";
    if (v.odometer_km !== "" && !isKm(v.odometer_km)) return "The odometer must be 0 or more km";
  }
  return null;
};

const toFuelPayload = (v: TransactionFormValues, fuel: FuelFormView): FuelPayload => ({
  vehicle_id: Number(fuel.vehicleId),
  liters: Number(v.liters),
  is_full: v.is_full,
  // On edit an empty field clears the km; on add it's filled in at the next fill.
  trip_km: fuel.showTripKm ? (v.trip_km === "" ? null : Number(v.trip_km)) : undefined,
  previous_trip_km:
    fuel.previousKmLabel && v.previous_trip_km !== "" ? Number(v.previous_trip_km) : undefined,
});

// An empty odometer saves no reading (and on edit clears the saved one).
const toMaintenancePayload = (v: TransactionFormValues, maintenance: MaintenanceFormView): MaintenancePayload => ({
  vehicle_id: Number(maintenance.vehicleId),
  odometer_km: v.odometer_km === "" ? null : Number(v.odometer_km),
});

const toSavingPayload = (v: TransactionFormValues): SavingPayload => ({
  account_id: v.saving_account_id === "" ? null : Number(v.saving_account_id),
  is_withdrawal: v.direction === "WITHDRAW",
});

export const toTransactionPayload = (
  v: TransactionFormValues,
  fuel: FuelFormView,
  saving: SavingFormView,
  maintenance: MaintenanceFormView
): AddUserTransactionsDto => ({
  category_id: Number(v.category_id),
  description: v.description,
  amount: Number(v.amount),
  transaction_date: v.transaction_date,
  fuel: fuel.isFuel ? toFuelPayload(v, fuel) : undefined,
  saving: saving.isSaving ? toSavingPayload(v) : undefined,
  maintenance: maintenance.isMaintenance ? toMaintenancePayload(v, maintenance) : undefined,
});
