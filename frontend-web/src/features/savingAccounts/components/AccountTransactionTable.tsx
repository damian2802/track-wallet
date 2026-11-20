import type { AccountTransactionView } from "../utils/accountView";

interface AccountTransactionTableProps {
  rows: AccountTransactionView[];
}

// An account's deposits and withdrawals, newest first.
export default function AccountTransactionTable({ rows }: AccountTransactionTableProps) {
  return (
    <table className="table table-sm table-hover align-middle mb-0">
      <thead className="table-light sticky-top">
        <tr>
          <th>Date</th>
          <th>Description</th>
          <th>Type</th>
          <th className="text-end">Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t) => (
          <tr key={t.transaction_id}>
            <td className="text-nowrap">{t.dateLabel}</td>
            <td>{t.descriptionLabel}</td>
            <td>{t.typeLabel}</td>
            <td className={`text-end text-nowrap ${t.amountClass}`}>{t.amountLabel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
