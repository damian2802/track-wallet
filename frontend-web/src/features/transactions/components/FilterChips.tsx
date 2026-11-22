import type { FilterChip } from "../utils/transactionFilters";

interface FilterChipsProps {
  chips: FilterChip[];
  summaryLabel: string;
  onRemove: (chip: FilterChip) => void;
  onClearAll: () => void;
}

// The active filters as removable chips, "Clear all", and what the filtered list adds up to.
export default function FilterChips({ chips, summaryLabel, onRemove, onClearAll }: FilterChipsProps) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      {chips.map((chip) => (
        <span key={chip.key} className="badge rounded-pill text-bg-light border d-inline-flex align-items-center gap-1">
          {chip.label}
          <button
            type="button"
            className="btn-close btn-close-sm"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => onRemove(chip)}
          />
        </span>
      ))}
      {chips.length > 0 && (
        <button type="button" className="btn btn-sm btn-link p-0" onClick={onClearAll}>
          Clear all
        </button>
      )}
      {summaryLabel && <span className="small text-muted ms-auto">{summaryLabel}</span>}
    </div>
  );
}
