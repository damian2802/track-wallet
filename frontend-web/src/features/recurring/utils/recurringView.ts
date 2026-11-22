import type { RecurringTransaction } from "@project/shared-types/recurring";
import { formatAmount } from "../../../shared/utils/format";
import { CATEGORY_TYPE_TEXT_CLASS } from "../../../shared/utils/categoryTypes";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-05" → "5 Dec 2026". */
export const formatDay = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
};

/** "2027-02" → "Feb 2027". */
export const formatMonth = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${year}`;
};

const ordinal = (n: number) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
};

/** "Monthly on the 5th" / "Monthly on the 31st (or the last day)" / "Yearly on 12 Mar". */
export const scheduleLabel = (r: Pick<RecurringTransaction, "frequency" | "day_of_month" | "month_of_year">) => {
  if (r.frequency === "YEARLY") return `Yearly on ${r.day_of_month} ${MONTHS[(r.month_of_year ?? 1) - 1]}`;
  const lastDayNote = r.day_of_month > 28 ? " (or the last day)" : "";
  return `Monthly on the ${ordinal(r.day_of_month)}${lastDayNote}`;
};

export type RecurringStatus = "active" | "inactive" | "ended";

// A recurring item with its display values ready to render.
export interface RecurringItemView {
  item: RecurringTransaction;
  id: string;
  description: string;
  categoryLabel: string;
  amountLabel: string;
  amountClass: string;
  scheduleLabel: string;
  /** "Next: 5 Dec 2026", "Ended", or "Not active". */
  nextLabel: string;
  /** "Until Mar 2030 · Into ASNB · Last added 5 Nov 2026", "" when nothing to add. */
  detailLabel: string;
  status: RecurringStatus;
  statusBadge: { label: string; className: string } | null;
  isActive: boolean;
  /** An ended item can't be switched on (its dates are used up). */
  canToggle: boolean;
}

export const recurringStatus = (r: RecurringTransaction): RecurringStatus =>
  r.next_run_date === null ? "ended" : r.active ? "active" : "inactive";

export const toRecurringItemView = (r: RecurringTransaction): RecurringItemView => {
  const status = recurringStatus(r);
  const details = [
    r.end_month ? `Until ${formatMonth(r.end_month)}` : null,
    r.saving_account_name ? `Into ${r.saving_account_name}` : null,
    r.last_run_date ? `Last added ${formatDay(r.last_run_date)}` : null,
  ].filter(Boolean);

  return {
    item: r,
    id: r.id,
    description: r.description,
    categoryLabel: r.category_name,
    amountLabel: formatAmount(r.amount),
    amountClass: CATEGORY_TYPE_TEXT_CLASS[r.category_type],
    scheduleLabel: scheduleLabel(r),
    nextLabel:
      status === "ended" ? "Ended" : status === "inactive" ? "Not active" : `Next: ${formatDay(r.next_run_date as string)}`,
    detailLabel: details.join(" · "),
    status,
    statusBadge:
      status === "ended"
        ? { label: "Ended", className: "text-bg-secondary" }
        : status === "inactive"
          ? { label: "Not active", className: "text-bg-warning" }
          : null,
    isActive: r.active,
    canToggle: status !== "ended",
  };
};

// Same order as the backend: active by next date, then not active, ended last.
export const sortRecurring = (list: RecurringTransaction[]) =>
  [...list].sort(
    (a, b) =>
      Number(a.next_run_date === null) - Number(b.next_run_date === null) ||
      Number(b.active) - Number(a.active) ||
      (a.next_run_date ?? "").localeCompare(b.next_run_date ?? "") ||
      Number(a.id) - Number(b.id)
  );
