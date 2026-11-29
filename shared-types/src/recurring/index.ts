// Types for the recurring transactions module (backend/src/api/recurring).
import type { CategoryType } from "../categories/index.ts";

export const RECURRING_FREQUENCIES = ["MONTHLY", "YEARLY"] as const;
export type RecurringFrequency = typeof RECURRING_FREQUENCIES[number];

export const RECURRING_DESCRIPTION_MAX_LENGTH = 100;

// Row returned by GET /api/recurring, and by create/update.
// An item repeats on day_of_month (1-31; 29-31 land on the last day of shorter
// months) every month, or every year in month_of_year (1-12, YEARLY only),
// from start_month to end_month (YYYY-MM, both included; null = no end).
// Dates are YYYY-MM-DD: next_run_date is the date the next transaction will
// be added on, null once the item has ended. Not active items are skipped.
export interface RecurringTransaction {
  id: string;
  category_id: string;
  category_name: string;
  category_type: CategoryType;
  description: string;
  amount: string;
  frequency: RecurringFrequency;
  day_of_month: number;
  month_of_year: number | null;
  start_month: string;
  end_month: string | null;
  next_run_date: string | null;
  last_run_date: string | null;
  active: boolean;
  /** Only for SAVING categories: the account each deposit is linked to. */
  saving_account_id: string | null;
  saving_account_name: string | null;
}

// month_of_year is required for YEARLY and must be null for MONTHLY.
export interface AddRecurringDto {
  category_id: number;
  description: string;
  amount: number;
  frequency: RecurringFrequency;
  day_of_month: number;
  month_of_year: number | null;
  start_month: string;
  end_month: string | null;
  saving_account_id: number | null;
}

// Changes apply to future transactions only. null clears end_month /
// saving_account_id. Switching to MONTHLY drops month_of_year; switching to
// YEARLY needs one (sent now or already saved).
export interface UpdateRecurringDto {
  id: number;
  category_id?: number;
  description?: string;
  amount?: number;
  frequency?: RecurringFrequency;
  day_of_month?: number;
  month_of_year?: number | null;
  start_month?: string;
  end_month?: string | null;
  saving_account_id?: number | null;
  active?: boolean;
}

// Response for DELETE /api/recurring/:id. The transactions it already added are kept.
export interface DeleteRecurringResponse {
  recurring_id: string;
}

// GET /api/recurring/upcoming?days=7 (1 to 31, default 7).
export interface GetUpcomingRecurringDto {
  days: number;
}

export interface UpcomingRecurringItem {
  recurring_id: string;
  description: string;
  category_name: string;
  category_type: CategoryType;
  amount: string;
  due_date: string;
}

// Response for GET /api/recurring/upcoming: active items due from today to
// today + days - 1 (Malaysia time), soonest first, and what the active items
// add up to in the current month (each item counted once if it has a due date
// in this month, whether or not it has been added yet).
export interface GetUpcomingRecurringResponse {
  items: UpcomingRecurringItem[];
  month: string;
  month_income: number;
  month_expense: number;
  month_saving: number;
}

// Most payments "ends after N payments" allows: 50 years of monthly ones.
export const RECURRING_MAX_PAYMENTS = 600;

// GET /api/recurring/preview: the dates an item set up like this would be added
// on, from today (Malaysia time). For an edit, send `id`: from today, but never a
// date that item already added. Send end_month (ends in that month), payments
// (ends after that many), or neither (never ends), not both.
export interface PreviewRecurringDto {
  id?: number;
  frequency: RecurringFrequency;
  day_of_month: number;
  /** 1-12, YEARLY only. */
  month_of_year: number | null;
  start_month: string;
  end_month: string | null;
  payments?: number;
}

export interface PreviewRecurringResponse {
  /** The first due dates (YYYY-MM-DD), at most 4. */
  dates: string[];
  /** How many dates in total; null when it never ends. */
  count: number | null;
  /** The last due date; null when there's none or it never ends. */
  last_date: string | null;
  /** The end month to save. With `payments`: the month of the last date (null if there's none). */
  end_month: string | null;
}
