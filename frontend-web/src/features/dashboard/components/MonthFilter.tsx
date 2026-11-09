interface MonthFilterProps {
  monthLabel: string;
  toggleLabel: string;
  canGoToPrevious: boolean;
  canGoToNext: boolean;
  disabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggle: () => void;
}

// "‹ November 2026 ›  [All time]" bar above the dashboard totals.
export default function MonthFilter({
  monthLabel,
  toggleLabel,
  canGoToPrevious,
  canGoToNext,
  disabled,
  onPrevious,
  onNext,
  onToggle,
}: MonthFilterProps) {
  return (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <div className="btn-group" role="group" aria-label="Month">
        <button
          type="button"
          className="btn btn-outline-secondary"
          aria-label="Previous month"
          onClick={onPrevious}
          disabled={disabled || !canGoToPrevious}
        >
          ‹
        </button>
        <span className="btn btn-outline-secondary disabled text-body fw-semibold">{monthLabel}</span>
        <button
          type="button"
          className="btn btn-outline-secondary"
          aria-label="Next month"
          onClick={onNext}
          disabled={disabled || !canGoToNext}
        >
          ›
        </button>
      </div>
      <button type="button" className="btn btn-link" onClick={onToggle} disabled={disabled}>
        {toggleLabel}
      </button>
    </div>
  );
}
