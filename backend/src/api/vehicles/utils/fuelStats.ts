// Fuel consumption maths for the vehicles module (no database): the service
// loads the fills and maintenance rows, these functions turn them into stats.
import type { FuelStats } from "@project/shared-types/vehicles";
import type { FillRow, MaintenanceRow } from "../repositories/vehicleRepos.js";
import { round, sum } from "../../../utils/math.js";

export interface Fill {
  transaction_id: string;
  vehicle_id: string;
  month: string;
  amount: number;
  liters: number;
  is_full: boolean;
  trip_km: number | null;
}

// A full-to-full segment, attributed to the full fill that ends it.
interface Segment {
  km: number;
  liters: number;
  cost: number;
}

export const toFill = (row: FillRow): Fill => ({
  transaction_id: row.transaction_id,
  vehicle_id: row.vehicle_id,
  month: row.month,
  amount: Number(row.amount),
  liters: Number(row.liters),
  is_full: row.is_full,
  trip_km: row.trip_km === null ? null : Number(row.trip_km),
});

/**
 * Full-to-full segments of one car's fills (oldest first), keyed by the
 * transaction id of the full fill that ends each segment.
 *
 * trip_km on a fill is the distance driven from that fill to the next one.
 * Between two full fills i and j, the car drove the trip_km of fills i..j-1
 * and used the liters of fills i+1..j (which also gives the cost). A segment
 * where any of those fills has no km is skipped.
 */
export const fullToFullSegments = (fills: Fill[]): Map<string, Segment> => {
  const segments = new Map<string, Segment>();
  let start = -1;

  fills.forEach((fill, j) => {
    if (!fill.is_full) return;

    if (start >= 0) {
      const driven = fills.slice(start, j).map((f) => f.trip_km);
      if (driven.every((km) => km !== null)) {
        const used = fills.slice(start + 1, j + 1);
        segments.set(fill.transaction_id, {
          km: sum(driven as number[]),
          liters: sum(used.map((f) => f.liters)),
          cost: sum(used.map((f) => f.amount)),
        });
      }
    }
    start = j;
  });

  return segments;
};

const groupByVehicle = (fills: Fill[]) => {
  const groups = new Map<string, Fill[]>();
  for (const fill of fills) {
    groups.set(fill.vehicle_id, [...(groups.get(fill.vehicle_id) ?? []), fill]);
  }
  return [...groups.values()];
};

/** Stats over `fills` and `maintenance` (oldest first, one or more cars), for one month or all time. */
export const calculateFuelStats = (
  fills: Fill[],
  month: string | undefined,
  tank_capacity_l: number | null,
  maintenance: MaintenanceRow[] = []
): FuelStats => {
  const inPeriod = (f: Fill) => month === undefined || f.month === month;
  const period = fills.filter(inPeriod);

  const total_liters = sum(period.map((f) => f.liters));
  const total_cost = sum(period.map((f) => f.amount));
  const withKm = period.filter((f) => f.trip_km !== null);
  const total_km = sum(withKm.map((f) => f.trip_km as number));

  // Segments ending in the period, across all cars.
  const segments: Segment[] = [];
  for (const carFills of groupByVehicle(fills)) {
    const carSegments = fullToFullSegments(carFills);
    for (const fill of carFills) {
      const segment = carSegments.get(fill.transaction_id);
      if (segment && inPeriod(fill)) segments.push(segment);
    }
  }

  let avg_km_per_l: number | null = null;
  let fuelPerKm: number | null = null;
  let km_per_l_is_approx = false;

  const segmentKm = sum(segments.map((s) => s.km));
  if (segments.length > 0) {
    avg_km_per_l = round(segmentKm / sum(segments.map((s) => s.liters)), 2);
    fuelPerKm = segmentKm > 0 ? sum(segments.map((s) => s.cost)) / segmentKm : null;
  } else if (total_km > 0) {
    // Fewer than two full fills: plain km / liters over the fills that have km.
    km_per_l_is_approx = true;
    avg_km_per_l = round(total_km / sum(withKm.map((f) => f.liters)), 2);
    fuelPerKm = sum(withKm.map((f) => f.amount)) / total_km;
  }

  const last = period[period.length - 1];
  const last_rm_per_l = last ? round(last.amount / last.liters, 3) : null;

  const services = maintenance.filter((m) => month === undefined || m.month === month);
  const maintenance_cost = round(sum(services.map((m) => Number(m.amount))), 2);
  const lastService = services[services.length - 1];

  // Fuel per km (same basis as rm_per_km) plus maintenance spread over the km
  // logged on the fills, so with no maintenance it equals rm_per_km. Unknown
  // when there's no fuel figure, or maintenance but no km to spread it over.
  let total_rm_per_km: number | null = null;
  if (fuelPerKm !== null && (maintenance_cost === 0 || total_km > 0)) {
    total_rm_per_km = round(fuelPerKm + (maintenance_cost === 0 ? 0 : maintenance_cost / total_km), 3);
  }

  return {
    fill_count: period.length,
    total_liters: round(total_liters, 3),
    total_cost: round(total_cost, 2),
    total_km: round(total_km, 1),
    avg_km_per_l,
    km_per_l_is_approx,
    rm_per_km: fuelPerKm === null ? null : round(fuelPerKm, 3),
    avg_rm_per_l: total_liters > 0 ? round(total_cost / total_liters, 3) : null,
    last_rm_per_l,
    full_tank_cost:
      tank_capacity_l !== null && last_rm_per_l !== null ? round(tank_capacity_l * last_rm_per_l, 2) : null,
    maintenance_count: services.length,
    maintenance_cost,
    last_maintenance_date: lastService?.day ?? null,
    last_maintenance_km: lastService?.odometer_km == null ? null : Number(lastService.odometer_km),
    total_rm_per_km,
  };
};
