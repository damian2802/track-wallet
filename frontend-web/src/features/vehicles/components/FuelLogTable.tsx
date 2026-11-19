import type { FuelLogView } from "../utils/vehicleView";

interface FuelLogTableProps {
  rows: FuelLogView[];
}

// A car's fills, newest first. km/L shows on fills that end a full-to-full segment.
export default function FuelLogTable({ rows }: FuelLogTableProps) {
  return (
    <table className="table table-sm table-hover align-middle mb-0">
      <thead className="table-light sticky-top">
        <tr>
          <th>Date</th>
          <th>Description</th>
          <th className="text-end">Liters</th>
          <th className="text-end">Cost</th>
          <th className="text-end">RM/L</th>
          <th className="text-end">Km</th>
          <th className="text-end">km/L</th>
          <th className="text-center">Full</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.transaction_id}>
            <td className="text-nowrap">{r.dateLabel}</td>
            <td>{r.descriptionLabel}</td>
            <td className="text-end text-nowrap">{r.litersLabel}</td>
            <td className="text-end text-nowrap">{r.costLabel}</td>
            <td className="text-end text-nowrap">{r.rmPerLLabel}</td>
            <td className="text-end text-nowrap">{r.kmLabel}</td>
            <td className="text-end">{r.kmPerLLabel}</td>
            <td className="text-center">{r.fullLabel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
