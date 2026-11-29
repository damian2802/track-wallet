import {
  RECURRING_DESCRIPTION_MAX_LENGTH,
  RECURRING_FREQUENCIES,
  RECURRING_MAX_PAYMENTS,
  type AddRecurringDto,
  type PreviewRecurringDto,
  type PreviewRecurringResponse,
  type RecurringFrequency,
  type RecurringTransaction,
  type UpdateRecurringDto,
} from "@project/shared-types/recurring";
import { MONEY_MAX } from "@project/shared-types/common";
import { formatDay } from "./recurringView";

// The dates themselves (first date, how many, "after N payments" → end month) are worked
// out by the backend (GET /api/recurring/preview), so the form shows what will really happen.

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Today in the browser as YYYY-MM-DD, for the form's starting values and year list. */
export const localToday = (now: Date = new Date()) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** How the item ends: never, in a month, or after a number of payments. */
export type EndsChoice = "NEVER" | "ON" | "AFTER";

// UI-only shape for the add/edit recurring form (inputs are strings).
export interface RecurringFormValues {
  category_id: string;
  description: string;
  amount: string;
  frequency: RecurringFrequency;
  day_of_month: string; // "1".."31"
  month_of_year: string; // "1".."12", used for YEARLY
  start_month: string; // YYYY-MM, used for MONTHLY
  start_year: string; // YYYY, used for YEARLY
  ends: EndsChoice;
  end_month: string; // YYYY-MM, used when ends = ON (MONTHLY)
  end_year: string; // YYYY, used when ends = ON (YEARLY)
  payments: string; // used when ends = AFTER
  saving_account_id: string; // "" = not linked
}

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

export const frequencyOptions = RECURRING_FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] }));
export const dayOptions = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
export const monthOptions = MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name }));
export const endsOptions = (frequency: RecurringFrequency): { value: EndsChoice; label: string }[] => [
  { value: "NEVER", label: "Never" },
  { value: "ON", label: frequency === "YEARLY" ? "In a year" : "In a month" },
  { value: "AFTER", label: "After a number of payments" },
];

const YEARS_AHEAD = 50;

/** This year to 50 years ahead, plus any older year an item being edited already uses. */
export const yearOptions = (today: string, ...usedYears: string[]) => {
  const thisYear = Number(today.slice(0, 4));
  const first = Math.min(thisYear, ...usedYears.filter((y) => /^\d{4}$/.test(y)).map(Number));
  return Array.from({ length: thisYear + YEARS_AHEAD - first + 1 }, (_, i) => {
    const year = String(first + i);
    return { value: year, label: year };
  });
};


/** `today` is YYYY-MM-DD: a new item starts this month, on today's day. */
export const emptyRecurringForm = (today: string): RecurringFormValues => ({
  category_id: "",
  description: "",
  amount: "",
  frequency: "MONTHLY",
  day_of_month: String(Number(today.slice(8, 10))),
  month_of_year: String(Number(today.slice(5, 7))),
  start_month: today.slice(0, 7),
  start_year: today.slice(0, 4),
  ends: "NEVER",
  end_month: "",
  end_year: "",
  payments: "",
  saving_account_id: "",
});

export const valuesFromRecurring = (r: RecurringTransaction): RecurringFormValues => ({
  category_id: r.category_id,
  description: r.description,
  amount: String(Number(r.amount)),
  frequency: r.frequency,
  day_of_month: String(r.day_of_month),
  month_of_year: String(r.month_of_year ?? Number(r.start_month.slice(5, 7))),
  start_month: r.start_month,
  start_year: r.start_month.slice(0, 4),
  ends: r.end_month === null ? "NEVER" : "ON",
  end_month: r.end_month ?? "",
  end_year: r.end_month?.slice(0, 4) ?? "",
  payments: "",
  saving_account_id: r.saving_account_id ?? "",
});

const hasMaxTwoDecimals = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
const isMonth = (v: string) => /^2\d{3}-(0[1-9]|1[0-2])$/.test(v);
const isYear = (v: string) => /^2\d{3}$/.test(v);
const isWholeBetween = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};

/**
 * Only the schedule inputs being filled in; null when they are. Shared by the full
 * check and the preview. Rules about the dates themselves (30 February...) come
 * back from the preview.
 */
export const scheduleError = (v: RecurringFormValues): string | null => {
  if (!isWholeBetween(v.day_of_month, 1, 31)) return "Please pick a day";
  if (v.frequency === "YEARLY") {
    if (!isWholeBetween(v.month_of_year, 1, 12)) return "Please pick a month";
    if (!isYear(v.start_year)) return "Please pick the year it starts";
    if (v.ends === "ON") {
      if (!isYear(v.end_year)) return "Please pick the year it ends";
      if (v.end_year < v.start_year) return "The end year can't be before the start year";
    }
  } else {
    if (!isMonth(v.start_month)) return "Please pick the month it starts";
    if (v.ends === "ON") {
      if (!isMonth(v.end_month)) return "Please pick the month it ends";
      if (v.end_month < v.start_month) return "The end month can't be before the start month";
    }
  }
  if (v.ends === "AFTER" && !isWholeBetween(v.payments, 1, RECURRING_MAX_PAYMENTS)) {
    return `Number of payments must be 1 to ${RECURRING_MAX_PAYMENTS}`;
  }
  return null;
};

// Returns an error message, or null when valid. Same rules as the backend.
export const validateRecurringForm = (v: RecurringFormValues): string | null => {
  if (v.category_id === "") return "Please choose a category";
  const description = v.description.trim();
  if (description.length === 0) return "Please enter a description";
  if (description.length > RECURRING_DESCRIPTION_MAX_LENGTH) {
    return `Description must be at most ${RECURRING_DESCRIPTION_MAX_LENGTH} characters`;
  }
  const amount = Number(v.amount);
  if (v.amount.trim() === "" || !Number.isFinite(amount) || amount <= 0 || amount > MONEY_MAX || !hasMaxTwoDecimals(amount)) {
    return "Amount must be more than 0 with at most 2 decimals";
  }
  return scheduleError(v);
};

/**
 * The schedule part of the payload. A yearly item's years become months: January
 * of the start year to December of the end year, so whole years count. "After N
 * payments" sends the end month the preview worked out for it (`paymentsEndMonth`).
 */
const toScheduleFields = (v: RecurringFormValues, paymentsEndMonth: string | null) => {
  const isYearly = v.frequency === "YEARLY";
  return {
    frequency: v.frequency,
    day_of_month: Number(v.day_of_month),
    month_of_year: isYearly ? Number(v.month_of_year) : null,
    start_month: isYearly ? `${v.start_year}-01` : v.start_month,
    end_month:
      v.ends === "AFTER" ? paymentsEndMonth : v.ends === "ON" ? (isYearly ? `${v.end_year}-12` : v.end_month) : null,
  };
};

/**
 * The preview request for the current inputs, or null while they aren't filled in.
 * `editing` makes it start after the dates that item already added.
 */
export const toPreviewQuery = (v: RecurringFormValues, editing: RecurringTransaction | null): PreviewRecurringDto | null => {
  if (scheduleError(v) !== null) return null;
  return {
    ...(editing ? { id: Number(editing.id) } : {}),
    ...toScheduleFields(v, null),
    ...(v.ends === "AFTER" ? { payments: Number(v.payments) } : {}),
  };
};

/** `isSavingCategory`: a saving account is only sent for a Saving category. */
export const toAddPayload = (
  v: RecurringFormValues,
  isSavingCategory: boolean,
  paymentsEndMonth: string | null
): AddRecurringDto => ({
  category_id: Number(v.category_id),
  description: v.description.trim(),
  amount: Number(v.amount),
  ...toScheduleFields(v, paymentsEndMonth),
  saving_account_id: isSavingCategory && v.saving_account_id !== "" ? Number(v.saving_account_id) : null,
});

export const toUpdatePayload = (
  editing: RecurringTransaction,
  v: RecurringFormValues,
  isSavingCategory: boolean,
  paymentsEndMonth: string | null
): UpdateRecurringDto => ({
  id: Number(editing.id),
  category_id: Number(v.category_id),
  description: v.description.trim(),
  amount: Number(v.amount),
  ...toScheduleFields(v, paymentsEndMonth),
  saving_account_id: isSavingCategory && v.saving_account_id !== "" ? Number(v.saving_account_id) : null,
});

const joinDates = (dates: string[]) => {
  const labels = dates.map(formatDay);
  return labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
};

/**
 * What will happen, from the backend's preview:
 * "3 transactions: 12 Dec 2026, 12 Jan 2027 and 12 Feb 2027, then it ends."
 * "" until the preview for the current inputs is in.
 */
export const scheduleSummary = (
  v: RecurringFormValues,
  preview: PreviewRecurringResponse | null,
  editing: RecurringTransaction | null
): string => {
  if (preview === null) return "";
  const text = summaryText(v, preview, editing);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const summaryText = (
  v: RecurringFormValues,
  { dates, count, last_date: lastDate }: PreviewRecurringResponse,
  editing: RecurringTransaction | null
): string => {
  const prefix = editing ? "From now on: " : "";
  const every = v.frequency === "MONTHLY" ? "every month" : "every year";

  if (count === null) {
    return dates.length === 0 ? `${prefix}no date left.` : `${prefix}first on ${formatDay(dates[0])}, then ${every}.`;
  }
  if (count === 0 || lastDate === null) return `${prefix}no transaction will be added: there's no date left before it ends.`;

  const label = `${count} transaction${count === 1 ? "" : "s"}`;
  if (count <= dates.length) return `${prefix}${label}: ${joinDates(dates)}, then it ends.`;
  return `${prefix}${label}, from ${formatDay(dates[0])} to ${formatDay(lastDate)}, then it ends.`;
};
