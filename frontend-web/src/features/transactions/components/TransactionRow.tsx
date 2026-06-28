import type { ChangeEvent } from "react";
import type { GetUserCategories, Transaction } from "@project/shared-types";
import type { TransactionFormValues } from "../transactionForm";

interface Props {
  transaction: Transaction;
  categories: GetUserCategories[];
  isEditing: boolean;
  values: TransactionFormValues;
  isSaving: boolean;
  onStartEdit: () => void;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

const formatAmount = (amount: string) => `RM ${Number(amount).toFixed(2)}`;
const formatDate = (date: string) => date.slice(0, 10);

export default function TransactionRow({
  transaction: t,
  categories,
  isEditing,
  values,
  isSaving,
  onStartEdit,
  onChange,
  onSave,
  onCancel,
  onDelete,
}: Props) {
  if (!isEditing) {
    // Clicking any data cell switches the row into edit mode.
    const clickable = {
      onClick: onStartEdit,
      style: { cursor: "pointer" } as const,
      title: "Click to edit",
    };
    return (
      <tr>
        <td {...clickable}>{formatDate(t.transaction_date)}</td>
        <td {...clickable}>{t.category_name ?? "—"}</td>
        <td {...clickable}>{t.description || "—"}</td>
        <td
          {...clickable}
          className={`text-end ${
            t.category_type === "INCOME" ? "text-success" : "text-danger"
          }`}
        >
          {formatAmount(t.amount)}
        </td>
        <td className="text-end">
          <button className="btn btn-sm btn-outline-danger" onClick={onDelete}>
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
