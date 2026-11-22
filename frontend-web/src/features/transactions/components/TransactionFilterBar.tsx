import type { ChangeEvent } from "react";
import type { CategoryType } from "@project/shared-types/categories";
import type { FilterValues, Period } from "../utils/transactionFilters";
import "../styles/TransactionFilterBar.css";

type Option<T extends string = string> = { value: T; label: string };

export interface FilterCategoryGroup {
  type: CategoryType;
  label: string;
  categories: { id: string; name: string; isChecked: boolean }[];
}

interface TransactionFilterBarProps {
  values: FilterValues;
  searchText: string;
  typeOptions: Option<CategoryType>[];
  periodOptions: Option<Period>[];
  categoryGroups: FilterCategoryGroup[];
  categoryButtonLabel: string;
  isCategoryMenuOpen: boolean;
  accountOptions: Option[];
  carOptions: Option[];
  showCustomDates: boolean;
  isMoreOpen: boolean;
  moreLabel: string;
  problem: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onToggleCategoryMenu: () => void;
  onToggleCategory: (categoryId: string) => void;
  onToggleMore: () => void;
}

// Search, type, categories and dates in one row; amount and source behind "More filters".
export default function TransactionFilterBar({
  values,
  searchText,
  typeOptions,
  periodOptions,
  categoryGroups,
  categoryButtonLabel,
  isCategoryMenuOpen,
  accountOptions,
  carOptions,
  showCustomDates,
  isMoreOpen,
  moreLabel,
  problem,
  onChange,
  onToggleCategoryMenu,
  onToggleCategory,
  onToggleMore,
}: TransactionFilterBarProps) {
  return (
    <div className="transaction-filter-bar">
      <div className="row g-2 align-items-end">
        <div className="col-md-4">
          <input
            type="search"
            name="q"
            className="form-control form-control-sm"
            placeholder="Search description, e.g. Grab"
            aria-label="Search description"
            value={searchText}
            maxLength={100}
            onChange={onChange}
          />
        </div>
        <div className="col-6 col-md-2">
          <select name="type" className="form-select form-select-sm" aria-label="Type" value={values.type} onChange={onChange}>
            <option value="">All types</option>
            {typeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-6 col-md-3 transaction-filter-bar__categories">
          <button
            type="button"
            className="form-select form-select-sm text-start text-truncate"
            aria-expanded={isCategoryMenuOpen}
            onClick={onToggleCategoryMenu}
          >
            {categoryButtonLabel}
          </button>
          {isCategoryMenuOpen && (
            <div className="transaction-filter-bar__menu card shadow-sm">
              <div className="card-body py-2">
                {categoryGroups.map((g) =>
                  g.categories.length === 0 ? null : (
                    <div key={g.type} className="mb-2">
                      <div className="small text-muted fw-semibold mb-1">{g.label}</div>
                      {g.categories.map((c) => (
                        <div key={c.id} className="form-check">
                          <input
                            id={`filter-category-${c.id}`}
                            type="checkbox"
                            className="form-check-input"
                            checked={c.isChecked}
                            onChange={() => onToggleCategory(c.id)}
                          />
                          <label htmlFor={`filter-category-${c.id}`} className="form-check-label">
                            {c.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  )
                )}
                <button type="button" className="btn btn-sm btn-outline-secondary w-100" onClick={onToggleCategoryMenu}>
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="col-6 col-md-2">
          <select name="period" className="form-select form-select-sm" aria-label="Dates" value={values.period} onChange={onChange}>
            {periodOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-6 col-md-1">
          <button type="button" className="btn btn-sm btn-link text-nowrap px-0" onClick={onToggleMore} aria-expanded={isMoreOpen}>
            {moreLabel}
          </button>
        </div>
      </div>

      {showCustomDates && (
        <div className="row g-2 mt-1">
          <div className="col-6 col-md-3">
            <label className="form-label small mb-0" htmlFor="filter-from">From</label>
            <input id="filter-from" type="date" name="from" className="form-control form-control-sm" value={values.from} onChange={onChange} />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small mb-0" htmlFor="filter-to">To</label>
            <input id="filter-to" type="date" name="to" className="form-control form-control-sm" value={values.to} onChange={onChange} />
          </div>
        </div>
      )}

      {isMoreOpen && (
        <div className="row g-2 mt-1">
          <div className="col-6 col-md-2">
            <label className="form-label small mb-0" htmlFor="filter-min">Min RM</label>
            <input id="filter-min" type="number" min="0" step="0.01" name="min" className="form-control form-control-sm" value={values.min} onChange={onChange} />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-0" htmlFor="filter-max">Max RM</label>
            <input id="filter-max" type="number" min="0" step="0.01" name="max" className="form-control form-control-sm" value={values.max} onChange={onChange} />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-0" htmlFor="filter-source">Added</label>
            <select id="filter-source" name="source" className="form-select form-select-sm" value={values.source} onChange={onChange}>
              <option value="">Any way</option>
              <option value="recurring">By a recurring item</option>
              <option value="typed">Typed in</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label small mb-0" htmlFor="filter-account">Account</label>
            <select id="filter-account" name="accountId" className="form-select form-select-sm" value={values.accountId} onChange={onChange}>
              <option value="">Any</option>
              {accountOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small mb-0" htmlFor="filter-car">Car (fuel)</label>
            <select id="filter-car" name="carId" className="form-select form-select-sm" value={values.carId} onChange={onChange}>
              <option value="">Any</option>
              {carOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {problem && <div className="small text-danger mt-1">{problem}</div>}
    </div>
  );
}
