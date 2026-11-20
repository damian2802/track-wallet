import type { ValuationView } from "../utils/accountView";

interface ValuationTableProps {
  rows: ValuationView[];
  isSaving: boolean;
  onDelete: (valuationId: string) => void;
}

// Values typed in for an account, newest first.
export default function ValuationTable({ rows, isSaving, onDelete }: ValuationTableProps) {
  return (
    <table className="table table-sm table-hover align-middle mb-0">
      <thead className="table-light sticky-top">
        <tr>
          <th>Date</th>
          <th className="text-end">Worth</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {rows.map((v) => (
          <tr key={v.id}>
            <td className="text-nowrap">{v.dateLabel}</td>
            <td className="text-end text-nowrap">{v.valueLabel}</td>
            <td className="text-end">
              <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(v.id)} disabled={isSaving}>
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
