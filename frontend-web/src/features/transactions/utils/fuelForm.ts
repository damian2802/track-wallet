import type { Vehicle } from "@project/shared-types/vehicles";
import type { TransactionFormValues } from "./transactionForm";

// What the fuel part of the add/edit form shows, worked out from the picked
// category, the user's cars and the form values.
export interface FuelFormView {
  /** The Fuel category is picked, so the fuel fields are shown and sent. */
  isFuel: boolean;
  vehicleOptions: { value: string; label: string }[];
  /** Hidden when there's exactly one car (it's picked automatically). */
  showVehiclePicker: boolean;
  /** No car to pick: the form links to the Vehicles page instead. */
  noVehicles: boolean;
  /** The car used for the fill ("" when none is picked yet). */
  vehicleId: string;
  /** Label for the "km since last fill" field; "" hides it. */
  previousKmLabel: string;
  /** The previous fill that previous_trip_km is saved onto. */
  previousFillId: string | null;
  /** "Km on this fill": only when editing a fill. */
  showTripKm: boolean;
}

/**
 * `editingVehicleId` is the car of the fill being edited (null when adding):
 * an archived car stays pickable for its own old fills.
 */
export const fuelFormView = (
  values: TransactionFormValues,
  fuelCategoryId: string | null,
  vehicles: Vehicle[],
  editingVehicleId: string | null,
  isEditing: boolean
): FuelFormView => {
  const pickable = vehicles.filter((v) => !v.archived || v.id === editingVehicleId);
  const vehicleId = values.vehicle_id !== "" ? values.vehicle_id : pickable.length === 1 ? pickable[0].id : "";
  const vehicle = pickable.find((v) => v.id === vehicleId);
  // The car's last fill still needs its km (only asked when adding a new fill).
  const lastFill = !isEditing && vehicle?.last_fill && vehicle.last_fill.trip_km === null ? vehicle.last_fill : null;

  return {
    isFuel: fuelCategoryId !== null && values.category_id === fuelCategoryId,
    vehicleOptions: pickable.map((v) => ({ value: v.id, label: v.archived ? `${v.name} (archived)` : v.name })),
    showVehiclePicker: pickable.length > 1,
    noVehicles: pickable.length === 0,
    vehicleId,
    previousKmLabel: lastFill && vehicle ? `Km since last fill (${vehicle.name})` : "",
    previousFillId: lastFill?.transaction_id ?? null,
    showTripKm: isEditing,
  };
};
