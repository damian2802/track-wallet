import type { ChangeEvent } from "react";
import { Link } from "react-router-dom";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { MaintenanceFormView } from "../utils/maintenanceForm";

interface MaintenanceFieldsProps {
  maintenance: MaintenanceFormView;
  values: TransactionFormValues;
  /** Small inputs for the inline edit row. */
  small?: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

// Car and odometer fields shown when the Car Maintenance category is picked.
// Renders Bootstrap columns: the caller wraps them in a `row`.
export default function MaintenanceFields({ maintenance, values, small = false, onChange }: MaintenanceFieldsProps) {
  const inputClass = small ? "form-control form-control-sm" : "form-control";
  const selectClass = small ? "form-select form-select-sm" : "form-select";
  const labelClass = small ? "form-label small mb-1" : "form-label";

  if (maintenance.noVehicles) {
    return (
      <div className="col-12 small">
        No cars yet. <Link to="/vehicles">Add a car</Link> to link maintenance to it.
      </div>
    );
  }

  return (
    <>
      {maintenance.showVehiclePicker && (
        <div className="col-md-3">
          <label className={labelClass}>Car</label>
          <select className={selectClass} name="maintenance_vehicle_id" value={values.maintenance_vehicle_id} onChange={onChange}>
            <option value="">Select...</option>
            {maintenance.vehicleOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="col-md-3">
        <label className={`${labelClass} d-block text-end`}>Odometer (km, optional)</label>
        <input
          type="number"
          step="0.1"
          min="0"
          className={`${inputClass} text-end`}
          name="odometer_km"
          value={values.odometer_km}
          onChange={onChange}
        />
      </div>
    </>
  );
}
