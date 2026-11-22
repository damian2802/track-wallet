import type { SavingAccount } from "@project/shared-types/savingAccounts";
import type { AccountItem } from "../utils/accountView";
import "../styles/AccountList.css";

interface AccountListProps {
  items: AccountItem[];
  onSelect: (id: string) => void;
  onEdit: (account: SavingAccount) => void;
}

// The user's accounts with what each is worth; picking one shows its details.
export default function AccountList({ items, onSelect, onEdit }: AccountListProps) {
  return (
    <div className="list-group">
      {items.map((a) => (
        <div
          key={a.id}
          className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${a.isSelected ? "active" : ""}`}
        >
          {/* min-width 0 lets this shrink and wrap instead of pushing Edit out of the row. */}
          <button
            type="button"
            className="account-list__main btn btn-link p-0 text-reset text-start text-decoration-none flex-grow-1"
            onClick={() => onSelect(a.id)}
          >
            <div className="d-flex flex-wrap justify-content-between column-gap-2">
              <span className="fw-semibold">
                {a.name}
                {a.isArchived && <span className="badge text-bg-secondary ms-2">Archived</span>}
              </span>
              <span className="fw-semibold text-nowrap">{a.valueLabel}</span>
            </div>
            <div className="d-flex flex-wrap justify-content-between column-gap-2 small">
              <span>{a.summary}</span>
              <span className={`text-nowrap ${a.isSelected ? "" : a.gainClass}`}>{a.gainLabel}</span>
            </div>
          </button>
          <button
            type="button"
            className={`btn btn-sm flex-shrink-0 ${a.isSelected ? "btn-light" : "btn-outline-secondary"}`}
            onClick={() => onEdit(a.account)}
          >
            Edit
          </button>
        </div>
      ))}
    </div>
  );
}
