// backend\src\api\vehicles\repositories\vehicleRepos.ts
import { getPool } from "../../../db/connection.js";
import {
  AddVehicleDto,
  GetFuelLogsDto,
  MaintenanceLog,
  UpdateVehicleDto,
  Vehicle,
} from "@project/shared-types/vehicles";

// Timestamps built inside json_build_object are formatted like pg's own Date
// output once JSON-encoded (2026-11-09T00:00:00.000Z), so dates look the same
// everywhere in the API.
const ISO_DATE = `'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'`;

// Small by nature (a user's own cars), so not paginated.
const VEHICLE_SELECT = `
  SELECT
    v.id,
    v.name,
    v.plate,
    v.fuel_type,
    v.tank_capacity_l,
    v.archived,
    (SELECT COUNT(*)::int FROM fuel_logs f WHERE f.vehicle_id = v.id) AS fuel_log_count,
    (SELECT COUNT(*)::int FROM maintenance_logs m WHERE m.vehicle_id = v.id) AS maintenance_count,
    (
      SELECT json_build_object(
        'transaction_id', t.id::text,
        'transaction_date', to_char(t.transaction_date AT TIME ZONE 'UTC', ${ISO_DATE}),
        'liters', f.liters::text,
        'trip_km', f.trip_km::text
      )
      FROM fuel_logs f
      JOIN transactions t ON t.id = f.transaction_id
      WHERE f.vehicle_id = v.id
      ORDER BY t.transaction_date DESC, t.id DESC
      LIMIT 1
    ) AS last_fill
  FROM vehicles v`;

export const getVehicles = async (user_id: string): Promise<Vehicle[]> => {
  const result = await getPool().query(`
    ${VEHICLE_SELECT}
    WHERE v.user_id = $1
    ORDER BY v.archived, LOWER(v.name), v.id`,
  [user_id]);

  return result.rows;
};

export const getVehicleById = async (user_id: string, id: number): Promise<Vehicle | undefined> => {
  const result = await getPool().query(`
    ${VEHICLE_SELECT}
    WHERE v.user_id = $1
      AND v.id = $2`,
  [user_id, id]);

  return result.rows[0];
};

// Case-insensitive, ignoring the car being renamed (exclude_id).
export const vehicleNameExists = async (user_id: string, name: string, exclude_id?: number) => {
  const result = await getPool().query(`
    SELECT 1 FROM vehicles
    WHERE user_id = $1
      AND LOWER(name) = LOWER($2)
      AND ($3::bigint IS NULL OR id <> $3)`,
  [user_id, name, exclude_id ?? null]);

  return result.rows.length > 0;
};

export const addVehicle = async (user_id: string, dto: AddVehicleDto): Promise<{ id: string }> => {
  const result = await getPool().query(`
    INSERT INTO vehicles (user_id, name, plate, fuel_type, tank_capacity_l)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id`,
  [user_id, dto.name, dto.plate, dto.fuel_type, dto.tank_capacity_l]);

  return result.rows[0];
};

export const updateVehicle = async (user_id: string, dto: UpdateVehicleDto): Promise<{ id: string } | undefined> => {
  const fields: string[] = [];
  const params: (string | number | boolean | null)[] = [];

  const set = (column: string, value: string | number | boolean | null) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (dto.name !== undefined) set("name", dto.name);
  if (dto.plate !== undefined) set("plate", dto.plate);
  if (dto.fuel_type !== undefined) set("fuel_type", dto.fuel_type);
  if (dto.tank_capacity_l !== undefined) set("tank_capacity_l", dto.tank_capacity_l);
  if (dto.archived !== undefined) set("archived", dto.archived);

  params.push(dto.id, user_id);

  const result = await getPool().query(`
    UPDATE vehicles
      SET ${fields.join(", ")}
      WHERE id = $${params.length - 1} AND user_id = $${params.length}
    RETURNING id`, params);

  return result.rows[0];
};

// Only deletes a car without fuel fills (fuel_logs.vehicle_id has no ON DELETE).
export const deleteVehicle = async (user_id: string, id: number): Promise<{ vehicle_id: string } | undefined> => {
  const result = await getPool().query(`
    DELETE FROM vehicles v
    WHERE v.user_id = $1
      AND v.id = $2
      AND NOT EXISTS (SELECT 1 FROM fuel_logs f WHERE f.vehicle_id = v.id)
    RETURNING v.id AS vehicle_id`,
  [user_id, id]);

  return result.rows[0];
};

// The car's fill just before (transaction_date, before_id). Without
// before_id (a new fill), that's the newest fill dated on or before the date.
export const getPreviousFill = async (
  user_id: string,
  vehicle_id: number,
  transaction_date: string,
  before_id: number | null
): Promise<{ transaction_id: string; trip_km: string | null } | undefined> => {
  const result = await getPool().query(`
    SELECT f.transaction_id, f.trip_km
    FROM fuel_logs f
    JOIN transactions t ON t.id = f.transaction_id
    WHERE t.user_id = $1
      AND f.vehicle_id = $2
      AND (t.transaction_date, t.id) < ($3::timestamptz, $4::bigint)
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT 1`,
  [user_id, vehicle_id, transaction_date, before_id ?? "9223372036854775807"]);

  return result.rows[0];
};

export interface FillRow {
  transaction_id: string;
  vehicle_id: string;
  month: string;
  amount: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
}

// Every fill of one car (or of all the user's cars when vehicle_id is null),
// oldest first. The stats need the whole history to find full-to-full segments;
// a car gets a few fills a month, so this stays small.
export const getFills = async (user_id: string, vehicle_id: number | null): Promise<FillRow[]> => {
  const result = await getPool().query(`
    SELECT
      f.transaction_id,
      f.vehicle_id,
      to_char(t.transaction_date, 'YYYY-MM') AS month,
      t.amount,
      f.liters,
      f.is_full,
      f.trip_km
    FROM fuel_logs f
    JOIN transactions t ON t.id = f.transaction_id
    WHERE t.user_id = $1
      AND ($2::bigint IS NULL OR f.vehicle_id = $2)
    ORDER BY t.transaction_date, t.id`,
  [user_id, vehicle_id]);

  return result.rows;
};

export interface FuelLogRow {
  transaction_id: string;
  transaction_date: string;
  description: string;
  amount: string;
  liters: string;
  is_full: boolean;
  trip_km: string | null;
}

export const getFuelLogs = async (user_id: string, vehicle_id: number, dto: GetFuelLogsDto) => {
  const params: (string | number)[] = [user_id, vehicle_id];
  let cursor = "";

  if (dto.last_transaction_date !== undefined && dto.last_id !== undefined) {
    params.push(dto.last_transaction_date, dto.last_id);
    cursor = `AND (t.transaction_date, t.id) < ($3, $4)`;
  }

  // Fetch one extra row to know whether another page exists.
  params.push(dto.limit + 1);

  const result = await getPool().query(`
    SELECT
      t.id AS transaction_id,
      t.transaction_date,
      t.description,
      t.amount,
      f.liters,
      f.is_full,
      f.trip_km
    FROM fuel_logs f
    JOIN transactions t ON t.id = f.transaction_id
    WHERE t.user_id = $1
      AND f.vehicle_id = $2
      ${cursor}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT $${params.length}`, params);

  const hasMore = result.rows.length > dto.limit;
  const rows: FuelLogRow[] = hasMore ? result.rows.slice(0, dto.limit) : result.rows;
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore
    ? { last_id: lastRow.transaction_id, last_transaction_date: lastRow.transaction_date }
    : null;

  return { rows, nextCursor };
};

export interface MaintenanceRow {
  transaction_id: string;
  vehicle_id: string;
  day: string;
  month: string;
  amount: string;
  odometer_km: string | null;
}

// Every maintenance of one car (or all the user's cars when vehicle_id is
// null), oldest first, for the stats. A few a year, so this stays small.
export const getMaintenanceRows = async (user_id: string, vehicle_id: number | null): Promise<MaintenanceRow[]> => {
  const result = await getPool().query(`
    SELECT
      m.transaction_id,
      m.vehicle_id,
      to_char(t.transaction_date, 'YYYY-MM-DD') AS day,
      to_char(t.transaction_date, 'YYYY-MM') AS month,
      t.amount,
      m.odometer_km
    FROM maintenance_logs m
    JOIN transactions t ON t.id = m.transaction_id
    WHERE t.user_id = $1
      AND ($2::bigint IS NULL OR m.vehicle_id = $2)
    ORDER BY t.transaction_date, t.id`,
  [user_id, vehicle_id]);

  return result.rows;
};

export const getMaintenanceLogs = async (user_id: string, vehicle_id: number, dto: GetFuelLogsDto) => {
  const params: (string | number)[] = [user_id, vehicle_id];
  let cursor = "";

  if (dto.last_transaction_date !== undefined && dto.last_id !== undefined) {
    params.push(dto.last_transaction_date, dto.last_id);
    cursor = `AND (t.transaction_date, t.id) < ($3, $4)`;
  }

  // Fetch one extra row to know whether another page exists.
  params.push(dto.limit + 1);

  const result = await getPool().query(`
    SELECT
      t.id AS transaction_id,
      t.transaction_date,
      t.description,
      t.amount,
      m.odometer_km
    FROM maintenance_logs m
    JOIN transactions t ON t.id = m.transaction_id
    WHERE t.user_id = $1
      AND m.vehicle_id = $2
      ${cursor}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT $${params.length}`, params);

  const hasMore = result.rows.length > dto.limit;
  const rows: MaintenanceLog[] = hasMore ? result.rows.slice(0, dto.limit) : result.rows;
  const lastRow = rows[rows.length - 1];
  const nextCursor = hasMore
    ? { last_id: lastRow.transaction_id, last_transaction_date: lastRow.transaction_date }
    : null;

  return { rows, nextCursor };
};
