import type { Vehicle } from "@project/shared-types/vehicles";
import type { TransactionFormValues } from "./transactionForm";

// What the maintenance part of the add/edit form shows: the car (required)
// and an optional odometer reading, when the Car Maintenance category is picked.
export interface MaintenanceFormView {
  /** The Car Maintenance category is picked, so the fields are shown and sent. */
  isMaintenance: boolean;
  vehicleOptions: { value: string; label: string }[];
  /** Hidden when there's exactly one car (it's picked automatically). */
  showVehiclePicker: boolean;
  /** No car to pick: the form links to the Vehicles page instead. */
  noVehicles: boolean;
  /** The car it's for ("" when none is picked yet). */
  vehicleId: string;
}

/**
 * `editingVehicleId` is the car of the maintenance being edited (null when
 * adding): an archived car stays pickable for its own old maintenance.
 */
export const maintenanceFormView = (
  values: TransactionFormValues,
  maintenanceCategoryId: string | null,
  vehicles: Vehicle[],
  editingVehicleId: string | null
): MaintenanceFormView => {
  const pickable = vehicles.filter((v) => !v.archived || v.id === editingVehicleId);
  const vehicleId =
    values.maintenance_vehicle_id !== "" ? values.maintenance_vehicle_id : pickable.length === 1 ? pickable[0].id : "";

  return {
    isMaintenance: maintenanceCategoryId !== null && values.category_id === maintenanceCategoryId,
    vehicleOptions: pickable.map((v) => ({ value: v.id, label: v.archived ? `${v.name} (archived)` : v.name })),
    showVehiclePicker: pickable.length > 1,
    noVehicles: pickable.length === 0,
    vehicleId,
  };
};
