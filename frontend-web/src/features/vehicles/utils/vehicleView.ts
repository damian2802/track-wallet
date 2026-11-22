import type { FuelLog, FuelStats, MaintenanceLog, Vehicle } from "@project/shared-types/vehicles";
import { formatAmount } from "../../../shared/utils/format";
import { FUEL_TYPE_LABELS } from "./vehicleForm";
import type { StatItem } from "../../../shared/components/StatCards";

/** "all" = every car together; null = nothing to show (no cars). */
export type VehicleSelection = string | "all" | null;

export const ALL_CARS = "all";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Same order as the backend: active cars first, then by name.
export const sortVehicles = (vehicles: Vehicle[]) =>
  [...vehicles].sort(
    (a, b) =>
      Number(a.archived) - Number(b.archived) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
      Number(a.id) - Number(b.id)
  );

export interface VehicleItem {
  vehicle: Vehicle;
  id: string;
  name: string;
  summary: string;
  isArchived: boolean;
  isSelected: boolean;
}

export const toVehicleItem = (v: Vehicle, selected: VehicleSelection): VehicleItem => ({
  vehicle: v,
  id: v.id,
  name: v.name,
  summary: [
    FUEL_TYPE_LABELS[v.fuel_type],
    v.plate,
    v.tank_capacity_l === null ? null : `${Number(v.tank_capacity_l)} L tank`,
    plural(v.fuel_log_count, "fill"),
    v.maintenance_count > 0 ? `${v.maintenance_count} maintenance` : null,
  ]
    .filter(Boolean)
    .join(" · "),
  isArchived: v.archived,
  isSelected: v.id === selected,
});

const DASH = "—";

/** The stat cards for one car (pass its tank size) or all cars (tankKnown ignored). */
export const toStatItems = (s: FuelStats, isAllCars: boolean, tankKnown: boolean): StatItem[] => {
  const items: StatItem[] = [
    {
      title: "Avg km/L",
      value: s.avg_km_per_l === null ? DASH : `${s.km_per_l_is_approx ? "≈ " : ""}${s.avg_km_per_l.toFixed(2)}`,
      hint: s.km_per_l_is_approx
        ? "Approx.: needs two full fills with km in between"
        : s.avg_km_per_l === null
          ? "Needs fills with km"
          : "Full-to-full",
      variant: "primary",
    },
    {
      title: "Cost per km",
      value: s.rm_per_km === null ? DASH : `RM ${s.rm_per_km.toFixed(3)}`,
      hint: "",
      variant: "info",
    },
    {
      title: "Last price per liter",
      value: s.last_rm_per_l === null ? DASH : `RM ${s.last_rm_per_l.toFixed(2)}`,
      hint: s.avg_rm_per_l === null ? "" : `Average RM ${s.avg_rm_per_l.toFixed(2)}`,
      variant: "info",
    },
    {
      title: "Fuel spend",
      value: formatAmount(s.total_cost),
      hint: `${plural(s.fill_count, "fill")} · ${Number(s.total_liters.toFixed(3))} L`,
      variant: "danger",
    },
    {
      title: "Distance",
      value: `${Number(s.total_km.toFixed(1))} km`,
      hint: "From the km logged on each fill",
      variant: "success",
    },
  ];

  items.push(
    {
      title: "Maintenance",
      value: formatAmount(s.maintenance_cost),
      hint:
        s.maintenance_count === 0
          ? isAllCars
            ? "No Car Maintenance transactions yet"
            : "No Car Maintenance transactions for this car yet"
          : [
              plural(s.maintenance_count, "time"),
              s.last_maintenance_date ? `last ${s.last_maintenance_date}` : null,
              s.last_maintenance_km === null ? null : `${s.last_maintenance_km} km`,
            ]
              .filter(Boolean)
              .join(" · "),
      variant: "danger",
    },
    {
      title: "All costs per km",
      value: s.total_rm_per_km === null ? DASH : `RM ${s.total_rm_per_km.toFixed(3)}`,
      hint: "Cost per km + maintenance over the km logged",
      variant: "dark",
    }
  );

  if (!isAllCars) {
    items.push({
      title: "Full tank",
      value: s.full_tank_cost === null ? DASH : formatAmount(s.full_tank_cost),
      hint: tankKnown ? "At the last price" : "Set the tank size to see this",
      variant: "primary",
    });
  }
  return items;
};

export interface FuelLogView {
  transaction_id: string;
  dateLabel: string;
  descriptionLabel: string;
  litersLabel: string;
  costLabel: string;
  rmPerLLabel: string;
  kmLabel: string;
  kmPerLLabel: string;
  fullLabel: string;
}

export const toFuelLogView = (f: FuelLog): FuelLogView => ({
  transaction_id: f.transaction_id,
  dateLabel: f.transaction_date.slice(0, 10),
  descriptionLabel: f.description || DASH,
  litersLabel: `${Number(f.liters)} L`,
  costLabel: formatAmount(f.amount),
  rmPerLLabel: `RM ${f.rm_per_l.toFixed(2)}`,
  kmLabel: f.trip_km === null ? DASH : `${Number(f.trip_km)} km`,
  kmPerLLabel: f.km_per_l === null ? DASH : f.km_per_l.toFixed(2),
  fullLabel: f.is_full ? "✓" : "",
});

export interface MaintenanceLogView {
  transaction_id: string;
  dateLabel: string;
  descriptionLabel: string;
  kmLabel: string;
  costLabel: string;
}

export const toMaintenanceLogView = (m: MaintenanceLog): MaintenanceLogView => ({
  transaction_id: m.transaction_id,
  dateLabel: m.transaction_date.slice(0, 10),
  descriptionLabel: m.description || DASH,
  kmLabel: m.odometer_km === null ? DASH : `${Number(m.odometer_km)} km`,
  costLabel: formatAmount(m.amount),
});
