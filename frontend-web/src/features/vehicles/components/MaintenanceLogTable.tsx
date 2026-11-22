import type { MaintenanceLogView } from "../utils/vehicleView";

interface MaintenanceLogTableProps {
  rows: MaintenanceLogView[];
}

// A car's maintenance, newest first.
export default function MaintenanceLogTable({ rows }: MaintenanceLogTableProps) {
  return (
    <table className="table table-sm table-hover align-middle mb-0">
      <thead className="table-light sticky-top">
        <tr>
          <th>Date</th>
          <th>Description</th>
          <th className="text-end">Odometer</th>
          <th className="text-end">Cost</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.transaction_id}>
            <td className="text-nowrap">{r.dateLabel}</td>
            <td>{r.descriptionLabel}</td>
            <td className="text-end text-nowrap">{r.kmLabel}</td>
            <td className="text-end text-nowrap">{r.costLabel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
