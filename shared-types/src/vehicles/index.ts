// Types for the vehicles & fuel module (backend/src/api/vehicles).
import type { GetUserTransactionsDto, TransactionCursor } from "../transactions/index.ts";

export const FUEL_TYPES = ["PETROL", "DIESEL"] as const;
export type FuelType = typeof FUEL_TYPES[number];

export const VEHICLE_NAME_MAX_LENGTH = 50;
export const VEHICLE_PLATE_MAX_LENGTH = 15;
export const TANK_CAPACITY_MIN_L = 1;
export const TANK_CAPACITY_MAX_L = 200;
export const TRIP_KM_MAX = 5000;

// The newest fill of a vehicle (by date, then id).
export interface LastFill {
  transaction_id: string;
  transaction_date: string;
  liters: string;
  trip_km: string | null;
}

// Row returned by GET /api/vehicles, and by create/update.
// NUMERIC columns come back as strings (tank_capacity_l: "40.0").
export interface Vehicle {
  id: string;
  name: string;
  plate: string | null;
  fuel_type: FuelType;
  tank_capacity_l: string | null;
  archived: boolean;
  fuel_log_count: number;
  /** Car Maintenance transactions linked to the car. */
  maintenance_count: number;
  last_fill: LastFill | null;
}

export interface AddVehicleDto {
  name: string;
  plate: string | null;
  fuel_type: FuelType;
  tank_capacity_l: number | null;
}

export interface UpdateVehicleDto {
  id: number;
  name?: string;
  plate?: string | null;
  fuel_type?: FuelType;
  tank_capacity_l?: number | null;
  archived?: boolean;
}

// Response for DELETE /api/vehicles/:id (only cars without fuel fills).
export interface DeleteVehicleResponse {
  vehicle_id: string;
}

// `fuel` in a create/update transaction request.
export interface FuelPayload {
  vehicle_id: number;
  liters: number;
  is_full: boolean;
  /**
   * Km driven from this fill to the next one. Usually filled in at the next
   * fill through `previous_trip_km`. On update, omit it to keep the saved
   * value, or send null to clear it.
   */
  trip_km?: number | null;
  /** Saved onto this car's fill before this one, when that fill has no km yet. */
  previous_trip_km?: number;
}

// `fuel` on a Transaction.
export interface FuelInfo {
  vehicle_id: string;
  vehicle_name: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
}

// GET /api/vehicles/:id/fuel-logs (same cursor as GET /api/transactions/data).
export type GetFuelLogsDto = GetUserTransactionsDto;

// A fill in GET /api/vehicles/:id/fuel-logs. km_per_l and rm_per_km are set
// only on a fill that ends a full-to-full segment (null otherwise).
export interface FuelLog {
  transaction_id: string;
  transaction_date: string;
  description: string;
  amount: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
  rm_per_l: number;
  km_per_l: number | null;
  rm_per_km: number | null;
}

export interface GetFuelLogsResponse {
  rows: FuelLog[];
  nextCursor: TransactionCursor | null;
}

// GET /api/vehicles/:id/fuel-stats and GET /api/vehicles/fuel-stats (all
// cars), optional ?month=YYYY-MM. Numbers that can't be worked out are null.
export interface FuelStats {
  fill_count: number;
  total_liters: number;
  total_cost: number;
  /** Sum of trip_km of the fills in the period that have km. */
  total_km: number;
  /** Full-to-full average; approximate (km_per_l_is_approx) with fewer than two full fills. */
  avg_km_per_l: number | null;
  km_per_l_is_approx: boolean;
  rm_per_km: number | null;
  avg_rm_per_l: number | null;
  last_rm_per_l: number | null;
  /** tank_capacity_l x last_rm_per_l; null without a tank size, and for all cars. */
  full_tank_cost: number | null;
  /** Car Maintenance transactions in the period and what they cost. */
  maintenance_count: number;
  maintenance_cost: number;
  /** The latest maintenance (in the period), YYYY-MM-DD, and its odometer km if typed in. */
  last_maintenance_date: string | null;
  last_maintenance_km: number | null;
  /** (fuel + maintenance) / total_km over the period; null without km. */
  total_rm_per_km: number | null;
}

// ---- car maintenance ----

export const ODOMETER_KM_MAX = 9_999_999.9;

// `maintenance` in a create/update transaction request: required for the Car
// Maintenance category (category_key MAINTENANCE), rejected for any other.
export interface MaintenancePayload {
  vehicle_id: number;
  /** The odometer reading; on update, omit it to keep the saved value, or send null to clear it. */
  odometer_km?: number | null;
}

// `maintenance` on a Transaction.
export interface MaintenanceInfo {
  vehicle_id: string;
  vehicle_name: string;
  odometer_km: string | null;
}

// GET /api/vehicles/:id/maintenance-logs (same cursor as GET /api/transactions/data), newest first.
export interface MaintenanceLog {
  transaction_id: string;
  transaction_date: string;
  description: string;
  amount: string;
  odometer_km: string | null;
}

export interface GetMaintenanceLogsResponse {
  rows: MaintenanceLog[];
  nextCursor: TransactionCursor | null;
}
