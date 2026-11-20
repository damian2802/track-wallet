import type { ChangeEvent, FormEvent } from "react";
import type { ValuationFormValues } from "../utils/accountForm";

interface ValuationFormProps {
  values: ValuationFormValues;
  isSaving: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

// "Update value": what the account is worth on a day, from its app or statement.
export default function ValuationForm({ values, isSaving, onChange, onSubmit }: ValuationFormProps) {
  return (
    <form className="row g-2 align-items-end" onSubmit={onSubmit} noValidate>
      <div className="col-sm-4">
        <label htmlFor="valuation_date" className="form-label small mb-1">Date</label>
        <input
          id="valuation_date"
          name="valuation_date"
          type="date"
          className="form-control form-control-sm"
          value={values.valuation_date}
          onChange={onChange}
        />
      </div>
      <div className="col-sm-5">
        <label htmlFor="valuation_value" className="form-label small mb-1">Worth (RM)</label>
        <input
          id="valuation_value"
          name="value"
          type="number"
          step="0.01"
          min="0"
          className="form-control form-control-sm text-end"
          value={values.value}
          onChange={onChange}
        />
      </div>
      <div className="col-sm-3">
        <button type="submit" className="btn btn-primary btn-sm w-100" disabled={isSaving}>
          {isSaving ? "Saving..." : "Update value"}
        </button>
      </div>
    </form>
  );
}
