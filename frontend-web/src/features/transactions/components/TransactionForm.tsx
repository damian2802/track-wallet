import type { ChangeEvent, FormEvent } from "react";
import type { GetUserCategories } from "@project/shared-types";
import type { TransactionFormValues } from "../utils/transactionForm";

interface Props {
  categories: GetUserCategories[];
  values: TransactionFormValues;
  isSaving: boolean;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCategoryFocus: () => void;
}

export default function TransactionForm({
  categories,
  values,
  isSaving,
  error,
  onChange,
  onSubmit,
  onCategoryFocus,
}: Props) {
  return (
    <form className="row g-2 align-items-end" onSubmit={onSubmit}>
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
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.category_name}
            </option>
          ))}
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
        <label className="form-label">Amount (RM)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          className="form-control"
          name="amount"
          value={values.amount}
          onChange={onChange}
        />
      </div>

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

      <div className="col-md-2">
        <button type="submit" className="btn btn-primary w-100" disabled={isSaving}>
          {isSaving ? "Saving..." : "Add"}
        </button>
      </div>

      {error && <div className="col-12 text-danger small">{error}</div>}
    </form>
  );
}