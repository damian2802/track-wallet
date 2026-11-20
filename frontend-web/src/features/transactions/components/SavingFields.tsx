import type { ChangeEvent } from "react";
import { Link } from "react-router-dom";
import type { TransactionFormValues } from "../utils/transactionForm";
import { directionOptions, type SavingFormView } from "../utils/savingForm";

interface SavingFieldsProps {
  saving: SavingFormView;
  values: TransactionFormValues;
  /** Small inputs for the inline edit row. */
  small?: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

// Deposit/Withdraw and Account fields shown when a Saving category is picked.
// Renders Bootstrap columns: the caller wraps them in a `row`.
export default function SavingFields({ saving, values, small = false, onChange }: SavingFieldsProps) {
  const selectClass = small ? "form-select form-select-sm" : "form-select";
  const labelClass = small ? "form-label small mb-1" : "form-label";

  return (
    <>
      <div className="col-md-2">
        <label className={labelClass}>Type</label>
        <select className={selectClass} name="direction" value={values.direction} onChange={onChange}>
          {directionOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-3">
        <label className={labelClass}>Account</label>
        <select className={selectClass} name="saving_account_id" value={values.saving_account_id} onChange={onChange}>
          <option value="">None</option>
          {saving.accountOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {saving.noAccounts && (
        <div className="col-md-5 d-flex align-items-end small pb-2">
          <span>
            No accounts yet. <Link to="/accounts">Add one</Link> to track where your savings go.
          </span>
        </div>
      )}
    </>
  );
}
