import type { AccountItem } from "../../savingAccounts/utils/accountView";

interface AccountSummaryListProps {
  items: AccountItem[];
}

// Read-only list of accounts with what each is worth and its gain.
export default function AccountSummaryList({ items }: AccountSummaryListProps) {
  return (
    <ul className="list-group">
      {items.map((a) => (
        <li key={a.id} className="list-group-item d-flex flex-wrap justify-content-between align-items-center column-gap-3">
          <div>
            <div className="fw-semibold">{a.name}</div>
            <div className="small text-muted">{a.summary}</div>
          </div>
          <div className="text-end">
            <div className="fw-semibold text-nowrap">{a.valueLabel}</div>
            <div className={`small text-nowrap ${a.gainClass}`}>{a.gainLabel}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
