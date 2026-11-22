import { CATEGORY_TYPES, type CategoryType } from "@project/shared-types/categories";
import type { Transaction, TransactionFilters, TransactionSummary } from "@project/shared-types/transactions";
import { CATEGORY_TYPE_LABELS } from "../../../shared/utils/categoryTypes";
import { formatAmount } from "../../../shared/utils/format";

export const PERIODS = ["ALL", "THIS_MONTH", "LAST_MONTH", "THIS_YEAR", "CUSTOM"] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABELS: Record<Period, string> = {
  ALL: "All time",
  THIS_MONTH: "This month",
  LAST_MONTH: "Last month",
  THIS_YEAR: "This year",
  CUSTOM: "Custom dates",
};

export type Source = "" | "recurring" | "typed";

// What the filter bar shows, kept in the URL (?q=grab&type=EXPENSE&category=3,7...).
// Strings as in the inputs; "" = not set.
export interface FilterValues {
  q: string;
  type: CategoryType | "";
  categoryIds: string[];
  period: Period;
  from: string; // YYYY-MM-DD, used when period = CUSTOM
  to: string;
  min: string;
  max: string;
  source: Source;
  accountId: string;
  carId: string;
}

export const EMPTY_FILTERS: FilterValues = {
  q: "",
  type: "",
  categoryIds: [],
  period: "ALL",
  from: "",
  to: "",
  min: "",
  max: "",
  source: "",
  accountId: "",
  carId: "",
};

const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isAmount = (v: string) => v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
const isId = (v: string) => /^\d+$/.test(v) && Number(v) > 0;

/** Reads the filters from the URL, dropping anything malformed. */
export const filtersFromParams = (params: URLSearchParams): FilterValues => {
  const get = (key: string) => params.get(key) ?? "";
  const type = get("type");
  const period = get("period") as Period;
  const source = get("source");
  return {
    q: get("q"),
    type: (CATEGORY_TYPES as readonly string[]).includes(type) ? (type as CategoryType) : "",
    categoryIds: get("category").split(",").filter(isId),
    period: PERIODS.includes(period) ? period : "ALL",
    from: isDay(get("from")) ? get("from") : "",
    to: isDay(get("to")) ? get("to") : "",
    min: isAmount(get("min")) ? get("min") : "",
    max: isAmount(get("max")) ? get("max") : "",
    source: source === "recurring" || source === "typed" ? source : "",
    accountId: isId(get("account")) ? get("account") : "",
    carId: isId(get("car")) ? get("car") : "",
  };
};

/** The URL for the filters: only what's set, so a plain list keeps a clean URL. */
export const filtersToParams = (f: FilterValues): URLSearchParams => {
  const params = new URLSearchParams();
  if (f.q !== "") params.set("q", f.q);
  if (f.type !== "") params.set("type", f.type);
  if (f.categoryIds.length > 0) params.set("category", f.categoryIds.join(","));
  if (f.period !== "ALL") params.set("period", f.period);
  if (f.period === "CUSTOM" && f.from !== "") params.set("from", f.from);
  if (f.period === "CUSTOM" && f.to !== "") params.set("to", f.to);
  if (f.min !== "") params.set("min", f.min);
  if (f.max !== "") params.set("max", f.max);
  if (f.source !== "") params.set("source", f.source);
  if (f.accountId !== "") params.set("account", f.accountId);
  if (f.carId !== "") params.set("car", f.carId);
  return params;
};

const pad = (n: number) => String(n).padStart(2, "0");
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** First and last day of a preset, from [today]. */
export const periodRange = (period: Period, today: Date): { from?: string; to?: string } => {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (period) {
    case "THIS_MONTH":
      return { from: day(new Date(y, m, 1)), to: day(new Date(y, m + 1, 0)) };
    case "LAST_MONTH":
      return { from: day(new Date(y, m - 1, 1)), to: day(new Date(y, m, 0)) };
    case "THIS_YEAR":
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    default:
      return {};
  }
};

/**
 * The query for the API. A custom range with the dates the wrong way round is
 * left out until it's fixed (the bar shows why), rather than sent as a 400.
 */
export const toQueryFilters = (f: FilterValues, today: Date): TransactionFilters => {
  const range =
    f.period === "CUSTOM"
      ? f.from !== "" && f.to !== "" && f.to < f.from
        ? {}
        : { from: f.from || undefined, to: f.to || undefined }
      : periodRange(f.period, today);
  const min = f.min === "" ? undefined : Number(f.min);
  const max = f.max === "" ? undefined : Number(f.max);
  const amountsOk = min === undefined || max === undefined || max >= min;
  return {
    q: f.q.trim() === "" ? undefined : f.q.trim(),
    type: f.type === "" ? undefined : f.type,
    category_ids: f.categoryIds.length > 0 ? f.categoryIds.map(Number) : undefined,
    ...range,
    min_amount: amountsOk ? min : undefined,
    max_amount: amountsOk ? max : undefined,
    recurring: f.source === "" ? undefined : f.source === "recurring",
    saving_account_id: f.accountId === "" ? undefined : Number(f.accountId),
    vehicle_id: f.carId === "" ? undefined : Number(f.carId),
  };
};

/** Why the filters can't be used as typed, "" when fine. */
export const filtersProblem = (f: FilterValues): string => {
  if (f.period === "CUSTOM" && f.from !== "" && f.to !== "" && f.to < f.from) return "The To date is before the From date.";
  if (f.min !== "" && f.max !== "" && Number(f.max) < Number(f.min)) return "Max amount is below min amount.";
  return "";
};

export const hasAnyFilter = (q: TransactionFilters) => Object.values(q).some((v) => v !== undefined);

/** Whether a saved transaction belongs in the filtered list (same rules as the backend). */
export const matchesFilters = (t: Transaction, q: TransactionFilters): boolean => {
  const date = t.transaction_date.slice(0, 10);
  const amount = Number(t.amount);
  if (q.q !== undefined && !t.description.toLowerCase().includes(q.q.toLowerCase())) return false;
  if (q.type !== undefined && t.category_type !== q.type) return false;
  if (q.category_ids !== undefined && !q.category_ids.includes(Number(t.category_id))) return false;
  if (q.from !== undefined && date < q.from) return false;
  if (q.to !== undefined && date > q.to) return false;
  if (q.min_amount !== undefined && amount < q.min_amount) return false;
  if (q.max_amount !== undefined && amount > q.max_amount) return false;
  if (q.recurring !== undefined && (t.recurring_id !== null) !== q.recurring) return false;
  if (q.saving_account_id !== undefined && t.saving?.account_id !== String(q.saving_account_id)) return false;
  if (
    q.vehicle_id !== undefined &&
    t.fuel?.vehicle_id !== String(q.vehicle_id) &&
    t.maintenance?.vehicle_id !== String(q.vehicle_id)
  ) {
    return false;
  }
  return true;
};

/** Adds (sign 1) or removes (sign -1) a transaction's amount in the summary. */
export const adjustSummary = (s: TransactionSummary, t: Transaction, sign: 1 | -1): TransactionSummary => {
  const amount = Number(t.amount) * sign;
  return {
    count: s.count + sign,
    income: t.category_type === "INCOME" ? s.income + amount : s.income,
    expense: t.category_type === "EXPENSE" ? s.expense + amount : s.expense,
    saving: t.category_type === "SAVING" ? s.saving + (t.saving?.is_withdrawal ? -amount : amount) : s.saving,
  };
};

/** "23 transactions · RM 1,240.50 out · RM 4,000.00 in · RM 300.00 saved" (zero parts left out). */
export const summaryLabel = (s: TransactionSummary): string => {
  const parts = [`${s.count} transaction${s.count === 1 ? "" : "s"}`];
  if (s.expense !== 0) parts.push(`${formatAmount(s.expense)} out`);
  if (s.income !== 0) parts.push(`${formatAmount(s.income)} in`);
  if (s.saving !== 0) parts.push(`${formatAmount(s.saving)} saved`);
  return parts.join(" · ");
};

export interface FilterChip {
  key: string;
  label: string;
  /** The filters with this one removed. */
  without: FilterValues;
}

/** One removable chip per active filter, with names looked up. */
export const filterChips = (
  f: FilterValues,
  names: { category: Map<string, string>; account: Map<string, string>; car: Map<string, string> }
): FilterChip[] => {
  const chips: FilterChip[] = [];
  if (f.q !== "") chips.push({ key: "q", label: `"${f.q}"`, without: { ...f, q: "" } });
  if (f.type !== "") chips.push({ key: "type", label: CATEGORY_TYPE_LABELS[f.type], without: { ...f, type: "" } });
  for (const id of f.categoryIds) {
    chips.push({
      key: `category-${id}`,
      label: names.category.get(id) ?? "Category",
      without: { ...f, categoryIds: f.categoryIds.filter((c) => c !== id) },
    });
  }
  if (f.period !== "ALL") {
    const label =
      f.period === "CUSTOM" ? `${f.from || "…"} to ${f.to || "…"}` : PERIOD_LABELS[f.period];
    chips.push({ key: "period", label, without: { ...f, period: "ALL", from: "", to: "" } });
  }
  if (f.min !== "") chips.push({ key: "min", label: `≥ ${formatAmount(f.min)}`, without: { ...f, min: "" } });
  if (f.max !== "") chips.push({ key: "max", label: `≤ ${formatAmount(f.max)}`, without: { ...f, max: "" } });
  if (f.source !== "") {
    chips.push({ key: "source", label: f.source === "recurring" ? "Recurring only" : "Typed in only", without: { ...f, source: "" } });
  }
  if (f.accountId !== "") {
    chips.push({ key: "account", label: names.account.get(f.accountId) ?? "Account", without: { ...f, accountId: "" } });
  }
  if (f.carId !== "") chips.push({ key: "car", label: names.car.get(f.carId) ?? "Car", without: { ...f, carId: "" } });
  return chips;
};
