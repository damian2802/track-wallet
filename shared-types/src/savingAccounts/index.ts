// Types for the saving accounts module (backend/src/api/savingAccounts).

export const SAVING_ACCOUNT_TYPES = ["SAVINGS", "INVESTMENT"] as const;
export type SavingAccountType = typeof SAVING_ACCOUNT_TYPES[number];

export const SAVING_ACCOUNT_NAME_MAX_LENGTH = 50;

// Row returned by GET /api/saving-accounts, and by create/update.
// contributed = deposits - withdrawals (all time). current_value = the latest
// valuation plus deposits/withdrawals dated after it, or contributed when the
// account has no valuation yet. gain = current_value - contributed.
export interface SavingAccount {
  id: string;
  name: string;
  account_type: SavingAccountType;
  archived: boolean;
  transaction_count: number;
  contributed: number;
  current_value: number;
  gain: number;
  /** gain / contributed in %, null when contributed is 0 or less. */
  gain_pct: number | null;
  /** Date (YYYY-MM-DD) of the latest valuation, null without one. */
  last_valued_at: string | null;
}

export interface AddSavingAccountDto {
  name: string;
  account_type: SavingAccountType;
}

export interface UpdateSavingAccountDto {
  id: number;
  name?: string;
  account_type?: SavingAccountType;
  archived?: boolean;
}

// Response for DELETE /api/saving-accounts/:id (only accounts with no transactions).
export interface DeleteSavingAccountResponse {
  account_id: string;
}

// `saving` in a create/update transaction request.
export interface SavingPayload {
  /** null = not linked to an account (a withdrawal needs one). */
  account_id: number | null;
  is_withdrawal: boolean;
}

// `saving` on a Transaction.
export interface SavingInfo {
  account_id: string | null;
  account_name: string | null;
  is_withdrawal: boolean;
}

// A value typed in for an account. valuation_date is YYYY-MM-DD.
export interface AccountValuation {
  id: string;
  account_id: string;
  valuation_date: string;
  value: string;
}

export interface AddAccountValuationDto {
  account_id: number;
  valuation_date: string;
  value: number;
}

// GET /api/saving-accounts/:id/valuations, newest first.
export interface GetAccountValuationsDto {
  limit: number;
  last_id?: number;
  last_valuation_date?: string;
}

export interface ValuationCursor {
  last_id: string;
  last_valuation_date: string;
}

export interface GetAccountValuationsResponse {
  rows: AccountValuation[];
  nextCursor: ValuationCursor | null;
}

// POST /api/saving-accounts/:id/valuations: the new valuation and the account
// with its updated numbers.
export interface AddAccountValuationResponse {
  valuation: AccountValuation;
  account: SavingAccount;
}

// DELETE /api/saving-accounts/:id/valuations/:valuationId.
export interface DeleteAccountValuationResponse {
  valuation_id: string;
  account: SavingAccount;
}
