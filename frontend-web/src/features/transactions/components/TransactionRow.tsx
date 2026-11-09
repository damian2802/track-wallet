import type { ChangeEvent } from "react";
import type { GetUserCategories } from "@project/shared-types";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { TransactionView } from "../utils/transactionView";
import "../styles/TransactionRow.css";

export interface TransactionRowProps {
  transaction: TransactionView;
  categories: GetUserCategories[];
  isEditing: boolean;
  values: TransactionFormValues;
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
  categories,
  isEditing,
  values,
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
        <td {...clickable}>{t.descriptionLabel}</td>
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
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.category_name}
            </option>
          ))}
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
  );
}
