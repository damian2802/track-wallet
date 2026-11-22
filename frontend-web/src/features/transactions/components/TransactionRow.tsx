import type { ChangeEvent } from "react";
import type { Category } from "@project/shared-types/categories";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { FuelFormView } from "../utils/fuelForm";
import type { SavingFormView } from "../utils/savingForm";
import type { MaintenanceFormView } from "../utils/maintenanceForm";
import type { TransactionView } from "../utils/transactionView";
import type { CategoryGroup } from "../../../shared/utils/categoryTypes";
import CategoryOptions from "../../../shared/components/CategoryOptions";
import FuelFields from "./FuelFields";
import SavingFields from "./SavingFields";
import MaintenanceFields from "./MaintenanceFields";
import "../styles/TransactionRow.css";

export interface TransactionRowProps {
  transaction: TransactionView;
  categoryGroups: CategoryGroup<Category>[];
  isEditing: boolean;
  values: TransactionFormValues;
  fuel: FuelFormView;
  saving: SavingFormView;
  maintenance: MaintenanceFormView;
  isSaving: boolean;
  isDeleting: boolean;
  onStartEdit: () => void;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

export default function TransactionRow({
  transaction: t,
  categoryGroups,
  isEditing,
  values,
  fuel,
  saving,
  maintenance,
  isSaving,
  isDeleting,
  onStartEdit,
  onChange,
  onSave,
  onCancel,
  onDelete,
}: TransactionRowProps) {
  if (!isEditing) {
    // Clicking any data cell switches the row into edit mode.
    const clickable = {
      onClick: onStartEdit,
      className: "transaction-row__cell--clickable",
      title: "Click to edit",
    };
    return (
      <tr>
        <td {...clickable}>{t.dateLabel}</td>
        <td {...clickable}>{t.categoryLabel}</td>
        <td {...clickable}>
          {t.descriptionLabel}
          {t.isRecurring && (
            <span className="badge text-bg-light border ms-2" title="Added automatically by a recurring item">
              Recurring
            </span>
          )}
          {t.fuelLabel && <div className="small text-muted">{t.fuelLabel}</div>}
          {t.savingLabel && <div className="small text-muted">{t.savingLabel}</div>}
          {t.maintenanceLabel && <div className="small text-muted">{t.maintenanceLabel}</div>}
        </td>
        <td {...clickable} className={`${clickable.className} text-end ${t.amountClass}`}>
          {t.amountLabel}
        </td>
        <td className="text-end">
          <button className="btn btn-sm btn-outline-danger" onClick={onDelete} disabled={isDeleting}>
            Delete
          </button>
        </td>
      </tr>
    );
  }

  return (
    <>
      <tr>
        <td>
          <input
            type="date"
            className="form-control form-control-sm"
            name="transaction_date"
            value={values.transaction_date}
            onChange={onChange}
          />
        </td>
        <td>
          <select
            className="form-select form-select-sm"
            name="category_id"
            value={values.category_id}
            onChange={onChange}
          >
            <CategoryOptions groups={categoryGroups} />
          </select>
        </td>
        <td>
          <input
            type="text"
            className="form-control form-control-sm"
            name="description"
            value={values.description}
            onChange={onChange}
          />
        </td>
        <td>
          <input
            type="number"
            step="0.01"
            min="0"
            className="form-control form-control-sm text-end"
            name="amount"
            value={values.amount}
            onChange={onChange}
          />
        </td>
        <td className="text-end text-nowrap">
          <button className="btn btn-sm btn-success me-2" onClick={onSave} disabled={isSaving}>
            {isSaving ? "Saving…" : "Save"}
          </button>
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </button>
        </td>
      </tr>
      {fuel.isFuel && (
        <tr>
          <td colSpan={5}>
            <div className="row g-2 align-items-end">
              <FuelFields fuel={fuel} values={values} small onChange={onChange} />
            </div>
          </td>
        </tr>
      )}
      {maintenance.isMaintenance && (
        <tr>
          <td colSpan={5}>
            <div className="row g-2 align-items-end">
              <MaintenanceFields maintenance={maintenance} values={values} small onChange={onChange} />
            </div>
          </td>
        </tr>
      )}
      {saving.isSaving && (
        <tr>
          <td colSpan={5}>
            <div className="row g-2 align-items-end">
              <SavingFields saving={saving} values={values} small onChange={onChange} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
