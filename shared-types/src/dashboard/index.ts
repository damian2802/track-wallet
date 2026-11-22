// Types for the dashboard module (backend/src/api/dashboard).

// Response for GET /api/dashboard (optional ?month=YYYY-MM-DD).
// total_saving = deposits - withdrawals (negative in a month with more out than in).
// total_balance = total_income - total_expense - total_saving.
export interface GetDashboardDataResponse {
  total_income: number;
  total_expense: number;
  total_saving: number;
  total_balance: number;
  /**
   * All-time balance + current value of the active saving accounts. Always
   * all time, even when a month is asked for.
   */
  net_worth: number;
}

// GET /api/dashboard/categories: how a month's (or all time's) expenses or
// income split per category. Saving is left out (withdrawals can make a
// category negative).
export const CATEGORY_BREAKDOWN_TYPES = ["EXPENSE", "INCOME"] as const;
export type CategoryBreakdownType = typeof CATEGORY_BREAKDOWN_TYPES[number];

// How many categories get their own chart colour; the rest share "Other".
export const CATEGORY_COLOR_SLOTS = 8;

export interface GetCategoryBreakdownDto {
  type: CategoryBreakdownType;
  /** Any day in the month; leave out for all time. */
  month?: string;
}

// One category with spending/income in the period. share is % of the total
// (1 decimal). color_slot (1-8) follows the category's position among the
// user's categories of this type, oldest first, so a category keeps its colour
// from month to month; null past the 8th (shown in "Other").
export interface CategoryBreakdownItem {
  category_id: string;
  category_name: string;
  total: number;
  transaction_count: number;
  share: number;
  color_slot: number | null;
}

// Response for GET /api/dashboard/categories, largest first. Categories with
// nothing in the period are left out.
export interface GetCategoryBreakdownResponse {
  type: CategoryBreakdownType;
  month: string | null;
  total: number;
  categories: CategoryBreakdownItem[];
}
