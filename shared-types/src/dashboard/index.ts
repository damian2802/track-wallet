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
