import type { GetUserCategories, Transaction } from "@project/shared-types";
import type { TransactionEditor } from "../hooks/useTransactionEditor";
import TransactionRow from "./TransactionRow";

interface Props {
  transactions: Transaction[];
  categories: GetUserCategories[];
  editor: TransactionEditor;
}

export default function TransactionTable({ transactions, categories, editor }: Props) {
  const rows = transactions ?? [];

  if (rows.length === 0) {
    return <p className="text-muted p-3 mb-0">No transactions yet.</p>;
  }

  return (
    <table className="table table-hover align-middle mb-0">
      <thead className="table-light" style={{ position: "sticky", top: 0, zIndex: 1 }}>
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
            isEditing={editor.editingId === t.transaction_id}
            values={editor.values}
            isSaving={editor.isSaving}
            onStartEdit={() => editor.startEdit(t)}
            onChange={editor.onChange}
            onSave={editor.save}
            onCancel={editor.cancel}
            onDelete={() => editor.remove(t.transaction_id)}
          />
        ))}
      </tbody>
    </table>
  );
}
