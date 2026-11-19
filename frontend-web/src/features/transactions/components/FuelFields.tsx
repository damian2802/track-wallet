import type { ChangeEvent } from "react";
import { Link } from "react-router-dom";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { FuelFormView } from "../utils/fuelForm";

interface FuelFieldsProps {
  fuel: FuelFormView;
  values: TransactionFormValues;
  /** Small inputs for the inline edit row. */
  small?: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

// Car / Liters / Full / Km fields shown when the Fuel category is picked.
// Renders Bootstrap columns: the caller wraps them in a `row`.
export default function FuelFields({ fuel, values, small = false, onChange }: FuelFieldsProps) {
  const inputClass = small ? "form-control form-control-sm" : "form-control";
  const selectClass = small ? "form-select form-select-sm" : "form-select";
  const labelClass = small ? "form-label small mb-1" : "form-label";

  if (fuel.noVehicles) {
    return (
      <div className="col-12 small">
        No cars yet. <Link to="/vehicles">Add a car</Link> to log fuel fills.
      </div>
    );
  }

  return (
    <>
      {fuel.showVehiclePicker && (
        <div className="col-md-3">
          <label className={labelClass}>Car</label>
          <select className={selectClass} name="vehicle_id" value={values.vehicle_id} onChange={onChange}>
            <option value="">Select...</option>
            {fuel.vehicleOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="col-md-2">
        <label className={`${labelClass} d-block text-end`}>Liters</label>
        <input
          type="number"
          step="0.001"
          min="0"
          className={`${inputClass} text-end`}
          name="liters"
          value={values.liters}
          onChange={onChange}
        />
      </div>

      <div className="col-md-2 d-flex align-items-end">
        <div className="form-check mb-2">
          <input
            id={small ? "edit_is_full" : "add_is_full"}
            type="checkbox"
            className="form-check-input"
            name="is_full"
            checked={values.is_full}
            onChange={onChange}
          />
          <label htmlFor={small ? "edit_is_full" : "add_is_full"} className="form-check-label">
            Filled to full
          </label>
        </div>
      </div>

      {fuel.previousKmLabel && (
        <div className="col-md-3">
          <label className={labelClass}>{fuel.previousKmLabel}</label>
          <input
            type="number"
            step="0.1"
            min="0"
            className={`${inputClass} text-end`}
            name="previous_trip_km"
            value={values.previous_trip_km}
            onChange={onChange}
            placeholder="Optional"
          />
        </div>
      )}

      {fuel.showTripKm && (
        <div className="col-md-3">
          <label className={labelClass}>Km on this fill</label>
          <input
            type="number"
            step="0.1"
            min="0"
            className={`${inputClass} text-end`}
            name="trip_km"
            value={values.trip_km}
            onChange={onChange}
            placeholder="Added at the next fill"
          />
        </div>
      )}
    </>
  );
}
