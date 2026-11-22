import type { ChangeEvent, FormEvent } from "react";
import {
  TANK_CAPACITY_MAX_L,
  TANK_CAPACITY_MIN_L,
  VEHICLE_NAME_MAX_LENGTH,
  VEHICLE_PLATE_MAX_LENGTH,
  type FuelType,
} from "@project/shared-types/vehicles";
import type { VehicleFormValues } from "../utils/vehicleForm";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import SubmitButton from "../../../shared/components/SubmitButton";

interface VehicleFormProps {
  values: VehicleFormValues;
  fuelTypeOptions: { value: FuelType; label: string }[];
  submitLabel: string;
  isEditing: boolean;
  archiveLabel: string;
  archiveHint: string;
  canDelete: boolean;
  deleteHint: string;
  isSaving: boolean;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onToggleArchive: () => void;
  onDelete: () => void;
  onCancel: () => void;
}

export default function VehicleForm({
  values,
  fuelTypeOptions,
  submitLabel,
  isEditing,
  archiveLabel,
  archiveHint,
  canDelete,
  deleteHint,
  isSaving,
  error,
  onChange,
  onSubmit,
  onToggleArchive,
  onDelete,
  onCancel,
}: VehicleFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorAlert message={error} />

      <div className="mb-3">
        <label htmlFor="vehicle_name" className="form-label">Name</label>
        <input
          id="vehicle_name"
          name="name"
          type="text"
          className="form-control"
          value={values.name}
          maxLength={VEHICLE_NAME_MAX_LENGTH}
          onChange={onChange}
          placeholder="e.g. Axia"
          autoFocus
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-sm-6">
          <label htmlFor="vehicle_plate" className="form-label">Plate</label>
          <input
            id="vehicle_plate"
            name="plate"
            type="text"
            className="form-control"
            value={values.plate}
            maxLength={VEHICLE_PLATE_MAX_LENGTH}
            onChange={onChange}
            placeholder="Optional"
          />
        </div>
        <div className="col-sm-6">
          <label htmlFor="vehicle_fuel_type" className="form-label">Fuel</label>
          <select
            id="vehicle_fuel_type"
            name="fuel_type"
            className="form-select"
            value={values.fuel_type}
            onChange={onChange}
          >
            {fuelTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-3">
        <label htmlFor="vehicle_tank" className="form-label">Tank size (L)</label>
        <input
          id="vehicle_tank"
          name="tank_capacity_l"
          type="number"
          step="0.1"
          min={TANK_CAPACITY_MIN_L}
          max={TANK_CAPACITY_MAX_L}
          className="form-control"
          value={values.tank_capacity_l}
          onChange={onChange}
          placeholder="Optional"
        />
        <div className="form-text">Used for the full-tank cost and to catch typos in liters.</div>
      </div>

      {isEditing && (
        <div className="border-top pt-3 mb-3">
          <div className="d-flex gap-2 mb-1">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onToggleArchive} disabled={isSaving}>
              {archiveLabel}
            </button>
            {canDelete && (
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={onDelete} disabled={isSaving}>
                Delete car
              </button>
            )}
          </div>
          <div className="form-text">{archiveHint}</div>
          {deleteHint && <div className="form-text">{deleteHint}</div>}
        </div>
      )}

      <div className="d-flex justify-content-end gap-2">
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <SubmitButton label={submitLabel} loadingLabel="Saving..." isLoading={isSaving} />
      </div>
    </form>
  );
}
