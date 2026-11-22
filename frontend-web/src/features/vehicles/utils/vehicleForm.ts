import {
  FUEL_TYPES,
  TANK_CAPACITY_MAX_L,
  TANK_CAPACITY_MIN_L,
  VEHICLE_NAME_MAX_LENGTH,
  VEHICLE_PLATE_MAX_LENGTH,
  type AddVehicleDto,
  type FuelType,
  type Vehicle,
} from "@project/shared-types/vehicles";

// UI-only shape for the add/edit car form.
export interface VehicleFormValues {
  name: string;
  plate: string;
  fuel_type: FuelType;
  tank_capacity_l: string; // "" = unknown
}

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  PETROL: "Petrol",
  DIESEL: "Diesel",
};

export const fuelTypeOptions = FUEL_TYPES.map((value) => ({ value, label: FUEL_TYPE_LABELS[value] }));

export const emptyVehicleForm = (): VehicleFormValues => ({
  name: "",
  plate: "",
  fuel_type: "PETROL",
  tank_capacity_l: "",
});

export const valuesFromVehicle = (v: Vehicle): VehicleFormValues => ({
  name: v.name,
  plate: v.plate ?? "",
  fuel_type: v.fuel_type,
  tank_capacity_l: v.tank_capacity_l === null ? "" : String(Number(v.tank_capacity_l)),
});

// Returns an error message, or null when valid. Same rules as the backend.
export const validateVehicleForm = (v: VehicleFormValues): string | null => {
  const name = v.name.trim();
  if (name.length === 0) return "Please enter a name";
  if (name.length > VEHICLE_NAME_MAX_LENGTH) return `Name must be at most ${VEHICLE_NAME_MAX_LENGTH} characters`;
  if (v.plate.trim().length > VEHICLE_PLATE_MAX_LENGTH) {
    return `Plate must be at most ${VEHICLE_PLATE_MAX_LENGTH} characters`;
  }
  if (v.tank_capacity_l !== "") {
    const tank = Number(v.tank_capacity_l);
    if (!Number.isFinite(tank) || tank < TANK_CAPACITY_MIN_L || tank > TANK_CAPACITY_MAX_L) {
      return `Tank size must be ${TANK_CAPACITY_MIN_L} to ${TANK_CAPACITY_MAX_L} L`;
    }
  }
  return null;
};

export const toVehiclePayload = (v: VehicleFormValues): AddVehicleDto => ({
  name: v.name.trim(),
  plate: v.plate.trim() === "" ? null : v.plate.trim(),
  fuel_type: v.fuel_type,
  tank_capacity_l: v.tank_capacity_l === "" ? null : Number(v.tank_capacity_l),
});
