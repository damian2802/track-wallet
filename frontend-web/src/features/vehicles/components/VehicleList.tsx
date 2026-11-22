import type { Vehicle } from "@project/shared-types/vehicles";
import type { VehicleItem } from "../utils/vehicleView";

interface VehicleListProps {
  items: VehicleItem[];
  showAllCars: boolean;
  isAllCarsSelected: boolean;
  onSelect: (id: string) => void;
  onSelectAll: () => void;
  onEdit: (vehicle: Vehicle) => void;
}

// The user's cars; picking one shows its stats and fills.
export default function VehicleList({
  items,
  showAllCars,
  isAllCarsSelected,
  onSelect,
  onSelectAll,
  onEdit,
}: VehicleListProps) {
  return (
    <div className="list-group">
      {showAllCars && (
        <button
          type="button"
          className={`list-group-item list-group-item-action ${isAllCarsSelected ? "active" : ""}`}
          onClick={onSelectAll}
        >
          <div className="fw-semibold">All cars</div>
          <div className="small">Combined fuel stats</div>
        </button>
      )}
      {items.map((v) => (
        <div
          key={v.id}
          className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${v.isSelected ? "active" : ""}`}
        >
          <button type="button" className="btn btn-link p-0 text-reset text-start text-decoration-none flex-grow-1" onClick={() => onSelect(v.id)}>
            <div className="fw-semibold">
              {v.name}
              {v.isArchived && <span className="badge text-bg-secondary ms-2">Archived</span>}
            </div>
            <div className="small">{v.summary}</div>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${v.isSelected ? "btn-light" : "btn-outline-secondary"}`}
            onClick={() => onEdit(v.vehicle)}
          >
            Edit
          </button>
        </div>
      ))}
    </div>
  );
}
