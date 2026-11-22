import type { CSSProperties } from "react";
import type { BreakdownRow } from "../utils/categoryChart";
import "../styles/CategoryBreakdownList.css";

export interface CategoryBreakdownListRow extends BreakdownRow {
  sliceId: string;
  isActive: boolean;
}

interface CategoryBreakdownListProps {
  rows: CategoryBreakdownListRow[];
  onActiveChange: (sliceId: string | null) => void;
}

// Every category, largest first, with its amount and share: the figures behind the donut.
export default function CategoryBreakdownList({ rows, onActiveChange }: CategoryBreakdownListProps) {
  return (
    <ul className="list-group category-breakdown-list" onMouseLeave={() => onActiveChange(null)}>
      {rows.map((r) => (
        <li
          key={r.id}
          className={`list-group-item d-flex align-items-center gap-2 ${r.isActive ? "category-breakdown-list__row--active" : ""}`}
          onMouseEnter={() => onActiveChange(r.sliceId)}
        >
          <span className="category-breakdown-list__swatch" style={{ "--swatch-color": r.color } as CSSProperties} />
          <div className="flex-grow-1 text-truncate">
            <div className="text-truncate">{r.label}</div>
            <div className="small text-muted">{r.countLabel}</div>
          </div>
          <div className="text-end text-nowrap">
            <div className="fw-semibold">{r.amountLabel}</div>
            <div className="small text-muted">{r.shareLabel}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
