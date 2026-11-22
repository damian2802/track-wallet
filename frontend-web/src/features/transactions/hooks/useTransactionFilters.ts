import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import type { Category } from "@project/shared-types/categories";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import type { Vehicle } from "@project/shared-types/vehicles";
import {
  EMPTY_FILTERS,
  PERIODS,
  PERIOD_LABELS,
  filterChips,
  filtersFromParams,
  filtersProblem,
  filtersToParams,
  toQueryFilters,
  type FilterValues,
} from "../utils/transactionFilters";
import { categoryTypeOptions, groupByType } from "../../../shared/utils/categoryTypes";

const SEARCH_DELAY_MS = 300;

// The filter bar. The filters live in the URL (so a filtered view can be
// bookmarked and Back works); the search box waits a moment after typing
// before it changes the URL and the list.
export function useTransactionFilters(categories: Category[], accounts: SavingAccount[], vehicles: Vehicle[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(searchParams), [searchParams]);
  const [searchText, setSearchText] = useState(filters.q);
  const [isMoreOpen, setIsMoreOpen] = useState(
    () => filters.min !== "" || filters.max !== "" || filters.source !== "" || filters.accountId !== "" || filters.carId !== ""
  );
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  // Typing replaces the history entry instead of adding one per letter.
  const applyFilters = (next: FilterValues, replace = false) => setSearchParams(filtersToParams(next), { replace });

  useEffect(() => {
    if (searchText === filters.q) return;
    const timer = setTimeout(() => setSearchParams(filtersToParams({ ...filters, q: searchText }), { replace: true }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters, setSearchParams]);

  // Keep the box in step when the URL changes another way (Back, a chip, Clear
  // all): React's "adjust state when a value changes" pattern, during render.
  const [syncedQ, setSyncedQ] = useState(filters.q);
  if (filters.q !== syncedQ) {
    setSyncedQ(filters.q);
    setSearchText(filters.q);
  }

  const handleFilterChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "q") {
      setSearchText(value);
      return;
    }
    const next = { ...filters, [name]: value } as FilterValues;
    // Leaving custom dates drops them.
    if (name === "period" && value !== "CUSTOM") {
      next.from = "";
      next.to = "";
    }
    applyFilters(next, name === "from" || name === "to" || name === "min" || name === "max");
  };

  const handleToggleCategory = (categoryId: string) => {
    const ids = filters.categoryIds.includes(categoryId)
      ? filters.categoryIds.filter((id) => id !== categoryId)
      : [...filters.categoryIds, categoryId];
    applyFilters({ ...filters, categoryIds: ids });
  };

  const handleRemoveChip = (without: FilterValues) => applyFilters(without);

  const handleClearAll = () => {
    setSearchText("");
    applyFilters(EMPTY_FILTERS);
  };

  const names = {
    category: new Map(categories.map((c) => [c.id, c.category_name])),
    account: new Map(accounts.map((a) => [a.id, a.name])),
    car: new Map(vehicles.map((v) => [v.id, v.name])),
  };
  const chips = filterChips(filters, names);
  // The query only changes when the URL does, so the list doesn't reload on every render.
  const queryFilters = useMemo(() => toQueryFilters(filters, new Date()), [filters]);

  return {
    filters,
    searchText,
    queryFilters,
    isMoreOpen,
    setIsMoreOpen,
    isCategoryMenuOpen,
    setIsCategoryMenuOpen,
    typeOptions: categoryTypeOptions,
    periodOptions: PERIODS.map((value) => ({ value, label: PERIOD_LABELS[value] })),
    categoryGroups: groupByType(categories).map((g) => ({
      ...g,
      categories: g.categories.map((c) => ({ id: c.id, name: c.category_name, isChecked: filters.categoryIds.includes(c.id) })),
    })),
    categoryButtonLabel:
      filters.categoryIds.length === 0
        ? "All categories"
        : filters.categoryIds.length === 1
          ? (names.category.get(filters.categoryIds[0]) ?? "1 category")
          : `${filters.categoryIds.length} categories`,
    accountOptions: accounts.map((a) => ({ value: a.id, label: a.archived ? `${a.name} (archived)` : a.name })),
    carOptions: vehicles.map((v) => ({ value: v.id, label: v.archived ? `${v.name} (archived)` : v.name })),
    showCustomDates: filters.period === "CUSTOM",
    problem: filtersProblem(filters),
    chips,
    hasChips: chips.length > 0,
    moreLabel: isMoreOpen ? "Fewer filters" : "More filters",
    handleFilterChange,
    handleToggleCategory,
    handleRemoveChip,
    handleClearAll,
  };
}
