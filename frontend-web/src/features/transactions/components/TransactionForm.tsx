import type { ChangeEvent, FormEvent } from "react";
import type { Category } from "@project/shared-types/categories";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { FuelFormView } from "../utils/fuelForm";
import type { SavingFormView } from "../utils/savingForm";
import type { MaintenanceFormView } from "../utils/maintenanceForm";
import type { CategoryGroup } from "../../../shared/utils/categoryTypes";
import CategoryOptions from "../../../shared/components/CategoryOptions";
import FuelFields from "./FuelFields";
import SavingFields from "./SavingFields";
import MaintenanceFields from "./MaintenanceFields";

interface Props {
  categoryGroups: CategoryGroup<Category>[];
  values: TransactionFormValues;
  fuel: FuelFormView;
  saving: SavingFormView;
  maintenance: MaintenanceFormView;
  isSaving: boolean;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCategoryFocus: () => void;
}

export default function TransactionForm({
  categoryGroups,
  values,
  fuel,
  saving,
  maintenance,
  isSaving,
  error,
  onChange,
  onSubmit,
  onCategoryFocus,
}: Props) {
  return (
    <form className="row g-2 align-items-end" onSubmit={onSubmit}>
      <div className="col-md-2">
        <label className="form-label">Date</label>
        <input
          type="date"
          className="form-control"
          name="transaction_date"
          value={values.transaction_date}
          onChange={onChange}
        />
      </div>

      <div className="col-md-3">
        <label className="form-label">Category</label>
        <select
          className="form-select"
          name="category_id"
          value={values.category_id}
          onChange={onChange}
          onFocus={onCategoryFocus}
        >
          <option value="">Select...</option>
          <CategoryOptions groups={categoryGroups} />
        </select>
      </div>

      <div className="col-md-3">
        <label className="form-label">Description</label>
        <input
          type="text"
          className="form-control"
          name="description"
          value={values.description}
          onChange={onChange}
          placeholder="Optional"
        />
      </div>

      <div className="col-md-2">
        <label className="form-label d-block text-end">Amount (RM)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          className="form-control text-end"
          name="amount"
          value={values.amount}
          onChange={onChange}
        />
      </div>

      <div className="col-md-2">
        <button type="submit" className="btn btn-primary w-100" disabled={isSaving}>
          {isSaving ? "Saving..." : "Add"}
        </button>
      </div>

      {fuel.isFuel && <FuelFields fuel={fuel} values={values} onChange={onChange} />}
      {saving.isSaving && <SavingFields saving={saving} values={values} onChange={onChange} />}
      {maintenance.isMaintenance && <MaintenanceFields maintenance={maintenance} values={values} onChange={onChange} />}

      {error && <div className="col-12 text-danger small">{error}</div>}
    </form>
  );
}