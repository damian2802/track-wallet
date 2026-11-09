import type { ChangeEvent } from "react";
import type { GetUserCategories } from "@project/shared-types";
import type { TransactionFormValues } from "../utils/transactionForm";
import type { TransactionView } from "../utils/transactionView";
import TransactionRow from "./TransactionRow";

interface Props {
  rows: TransactionView[];
  categories: GetUserCategories[];
  editingId: number | null;
  editForm: TransactionFormValues;
  isSaving: boolean;
  isDeleting: boolean;
  onStartEdit: (transaction: TransactionView) => void;
  onEditFormChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDelete: (transactionId: number) => void;
}

export default function TransactionTable({
  rows,
  categories,
  editingId,
  editForm,
  isSaving,
  isDeleting,
  onStartEdit,
  onEditFormChange,
  onSaveEdit,
  onCancelEdit,
  onDelete,
}: Props) {
  if (rows.length === 0) {
    return <p className="text-muted p-3 mb-0">No transactions yet.</p>;
  }

  return (
    <table className="table table-hover align-middle mb-0">
      <thead className="table-light sticky-top">
        <tr>
          <th>Date</th>
          <th>Category</th>
          <th>Description</th>
          <th className="text-end">Amount</th>
          <th className="text-end">Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t) => (
          <TransactionRow
            key={t.transaction_id}
            transaction={t}
            categories={categories}
            isEditing={editingId === t.transaction_id}
            values={editForm}
            isSaving={isSaving}
            isDeleting={isDeleting}
            onStartEdit={() => onStartEdit(t)}
            onChange={onEditFormChange}
            onSave={onSaveEdit}
            onCancel={onCancelEdit}
            onDelete={() => onDelete(t.transaction_id)}
          />
        ))}
      </tbody>
    </table>
  );
}
