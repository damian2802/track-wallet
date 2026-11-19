import type { TransactionView } from "../utils/transactionView";
import TransactionRow, { type TransactionRowProps } from "./TransactionRow";
import "../styles/TransactionTable.css";

// Row props that are the same for every row; the table fills in the per-row ones.
type SharedRowProps = Omit<TransactionRowProps, "transaction" | "isEditing" | "onStartEdit" | "onDelete">;

interface TransactionTableProps {
  rows: TransactionView[];
  editingId: string | null;
  rowProps: SharedRowProps;
  onStartEdit: (transaction: TransactionView) => void;
  onDelete: (transactionId: string) => void;
}

export default function TransactionTable({
  rows,
  editingId,
  rowProps,
  onStartEdit,
  onDelete,
}: TransactionTableProps) {
  if (rows.length === 0) {
    return <p className="text-muted p-3 mb-0">No transactions yet.</p>;
  }

  return (
    <table className="transaction-table table table-hover align-middle mb-0">
      {/* Same widths as the add form's columns (col-md-2 / 3 / 3 / 2 / 2) so the two line up. */}
      <colgroup>
        <col className="transaction-table__col--date" />
        <col className="transaction-table__col--category" />
        <col className="transaction-table__col--description" />
        <col className="transaction-table__col--amount" />
        <col className="transaction-table__col--actions" />
      </colgroup>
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
            {...rowProps}
            transaction={t}
            isEditing={editingId === t.transaction_id}
            onStartEdit={() => onStartEdit(t)}
            onDelete={() => onDelete(t.transaction_id)}
          />
        ))}
      </tbody>
    </table>
  );
}
