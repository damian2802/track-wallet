interface SegmentedToggleProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  ariaLabel: string;
  onChange: (value: T) => void;
}

// A small row of buttons where exactly one is picked (e.g. Expense / Income).
export default function SegmentedToggle<T extends string>({ options, value, ariaLabel, onChange }: SegmentedToggleProps<T>) {
  return (
    <div className="btn-group btn-group-sm" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`btn ${value === o.value ? "btn-primary" : "btn-outline-primary"}`}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
