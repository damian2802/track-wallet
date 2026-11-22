import type { ChangeEvent, FormEvent } from "react";
import { CATEGORY_NAME_MAX_LENGTH, type CategoryType } from "@project/shared-types/categories";
import type { CategoryFormValues } from "../utils/categoryForm";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import SubmitButton from "../../../shared/components/SubmitButton";

interface CategoryFormProps {
  values: CategoryFormValues;
  typeOptions: { value: CategoryType; label: string }[];
  isTypeLocked: boolean;
  typeHint: string;
  typeWarning: string;
  submitLabel: string;
  isSaving: boolean;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export default function CategoryForm({
  values,
  typeOptions,
  isTypeLocked,
  typeHint,
  typeWarning,
  submitLabel,
  isSaving,
  error,
  onChange,
  onSubmit,
  onCancel,
}: CategoryFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorAlert message={error} />

      <div className="mb-3">
        <label htmlFor="category_name" className="form-label">Name</label>
        <input
          id="category_name"
          name="category_name"
          type="text"
          className="form-control"
          value={values.category_name}
          maxLength={CATEGORY_NAME_MAX_LENGTH}
          onChange={onChange}
          autoFocus
        />
      </div>

      <div className="mb-3">
        <label htmlFor="category_type" className="form-label">Type</label>
        <select
          id="category_type"
          name="category_type"
          className="form-select"
          value={values.category_type}
          onChange={onChange}
          disabled={isTypeLocked}
        >
          <option value="">Select...</option>
          {typeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {typeHint && <div className="form-text">{typeHint}</div>}
        {typeWarning && <div className="form-text text-warning-emphasis">{typeWarning}</div>}
      </div>

      <div className="d-flex justify-content-end gap-2">
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <SubmitButton label={submitLabel} loadingLabel="Saving..." isLoading={isSaving} />
      </div>
    </form>
  );
}
