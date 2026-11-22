import type { RecurringTransaction } from "@project/shared-types/recurring";
import type { RecurringItemView } from "../utils/recurringView";
import "../styles/RecurringList.css";

interface RecurringListProps {
  items: RecurringItemView[];
  togglingId: string | null;
  onToggleActive: (item: RecurringTransaction) => void;
  onEdit: (item: RecurringTransaction) => void;
}

// The user's recurring items: what, when, how much, with an Active switch.
export default function RecurringList({ items, togglingId, onToggleActive, onEdit }: RecurringListProps) {
  return (
    <ul className="list-group">
      {items.map((r) => (
        <li
          key={r.id}
          className={`list-group-item d-flex flex-wrap align-items-center gap-3 ${r.isActive ? "" : "recurring-list__item--muted"}`}
        >
          <div className="flex-grow-1 recurring-list__main">
            <div className="fw-semibold">
              {r.description}
              {r.statusBadge && <span className={`badge ms-2 ${r.statusBadge.className}`}>{r.statusBadge.label}</span>}
            </div>
            <div className="small text-muted">
              {r.categoryLabel} · {r.scheduleLabel}
            </div>
            {r.detailLabel && <div className="small text-muted">{r.detailLabel}</div>}
          </div>

          <div className="text-end">
            <div className={`fw-semibold text-nowrap ${r.amountClass}`}>{r.amountLabel}</div>
            <div className="small text-muted text-nowrap">{r.nextLabel}</div>
          </div>

          <div className="d-flex align-items-center gap-3">
            <div className="form-check form-switch mb-0" title={r.canToggle ? "Active" : "Ended"}>
              <input
                id={`recurring-active-${r.id}`}
                className="form-check-input"
                type="checkbox"
                role="switch"
                checked={r.isActive}
                disabled={!r.canToggle || togglingId !== null}
                onChange={() => onToggleActive(r.item)}
              />
              <label htmlFor={`recurring-active-${r.id}`} className="form-check-label small">
                Active
              </label>
            </div>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => onEdit(r.item)}>
              Edit
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
