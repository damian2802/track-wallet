// Limits shared by several modules (the backend validates with them, the forms check them first).

// Money columns (transactions.amount, recurring_transactions.amount,
// account_valuations.value) are NUMERIC(12,2): at most 10 digits before the point.
export const MONEY_MAX = 9_999_999_999.99;
// MONEY_MAX as it's written in messages.
export const MONEY_MAX_LABEL = "9,999,999,999.99";
