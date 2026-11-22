import type { UpcomingItemView } from "../utils/upcomingView";

interface UpcomingListProps {
  items: UpcomingItemView[];
  emptyLabel: string;
}

// Read-only list of recurring items coming up, soonest first.
export default function UpcomingList({ items, emptyLabel }: UpcomingListProps) {
  if (items.length === 0) return <p className="text-muted mb-0">{emptyLabel}</p>;

  return (
    <ul className="list-group">
      {items.map((i) => (
        <li key={i.id} className="list-group-item d-flex flex-wrap justify-content-between align-items-center column-gap-3">
          <div>
            <div className="fw-semibold">{i.description}</div>
            <div className="small text-muted">
              {i.dueLabel} · {i.categoryLabel}
            </div>
          </div>
          <div className={`fw-semibold text-nowrap ${i.amountClass}`}>{i.amountLabel}</div>
        </li>
      ))}
    </ul>
  );
}
