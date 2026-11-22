import type { ChangeEvent, FormEvent } from "react";
import {
  SAVING_ACCOUNT_NAME_MAX_LENGTH,
  type SavingAccountType,
} from "@project/shared-types/savingAccounts";
import type { AccountFormValues } from "../utils/accountForm";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import SubmitButton from "../../../shared/components/SubmitButton";

interface AccountFormProps {
  values: AccountFormValues;
  accountTypeOptions: { value: SavingAccountType; label: string }[];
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

export default function AccountForm({
  values,
  accountTypeOptions,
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
}: AccountFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorAlert message={error} />

      <div className="mb-3">
        <label htmlFor="account_name" className="form-label">Name</label>
        <input
          id="account_name"
          name="name"
          type="text"
          className="form-control"
          value={values.name}
          maxLength={SAVING_ACCOUNT_NAME_MAX_LENGTH}
          onChange={onChange}
          placeholder="e.g. ASNB"
          autoFocus
        />
      </div>

      <div className="mb-3">
        <label htmlFor="account_type" className="form-label">Type</label>
        <select id="account_type" name="account_type" className="form-select" value={values.account_type} onChange={onChange}>
          {accountTypeOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="form-text">Savings for a bank account like BSN, Investment for ASNB, stocks or gold.</div>
      </div>

      {isEditing && (
        <div className="border-top pt-3 mb-3">
          <div className="d-flex gap-2 mb-1">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onToggleArchive} disabled={isSaving}>
              {archiveLabel}
            </button>
            {canDelete && (
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={onDelete} disabled={isSaving}>
                Delete account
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
