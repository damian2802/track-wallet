import type { CSSProperties } from "react";
import { DONUT_RADIUS, type DonutSlice } from "../utils/categoryChart";
import "../styles/CategoryDonut.css";

export interface CategoryDonutSlice extends DonutSlice {
  isActive: boolean;
  isDimmed: boolean;
}

interface CategoryDonutProps {
  slices: CategoryDonutSlice[];
  centerValue: string;
  centerLabel: string;
  /** Read by screen readers; the list next to the ring carries the figures. */
  ariaLabel: string;
  onActiveChange: (sliceId: string | null) => void;
}

// A ring of slices with the total (or the hovered slice) in the middle.
export default function CategoryDonut({ slices, centerValue, centerLabel, ariaLabel, onActiveChange }: CategoryDonutProps) {
  return (
    <div className="category-donut" role="img" aria-label={ariaLabel}>
      <svg viewBox="0 0 120 120" className="category-donut__svg" onMouseLeave={() => onActiveChange(null)}>
        <circle cx="60" cy="60" r={DONUT_RADIUS} className="category-donut__track" />
        {slices.map((s) => (
          <circle
            key={s.id}
            cx="60"
            cy="60"
            r={DONUT_RADIUS}
            className={`category-donut__slice ${s.isActive ? "category-donut__slice--active" : ""} ${
              s.isDimmed ? "category-donut__slice--dimmed" : ""
            }`}
            style={{ "--slice-color": s.color } as CSSProperties}
            strokeDasharray={s.dashArray}
            strokeDashoffset={s.dashOffset}
            onMouseEnter={() => onActiveChange(s.id)}
          >
            <title>{s.label}</title>
          </circle>
        ))}
      </svg>
      <div className="category-donut__center">
        <div className="category-donut__value">{centerValue}</div>
        <div className="category-donut__label">{centerLabel}</div>
      </div>
    </div>
  );
}
