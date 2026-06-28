import type { Transaction } from "@project/shared-types";
import type { NewTransaction } from "./api/transactionsApi";

// UI-only shape for the add/edit forms (string-based, as the inputs produce).
export interface TransactionFormValues {
  category_id: number | "";
  description: string;
  amount: string;
  transaction_date: string;
}

const today = () => new Date().toISOString().slice(0, 10);

export const emptyTransactionForm = (): TransactionFormValues => ({
  category_id: "",
  description: "",
  amount: "",
  transaction_date: today(),
});

export const valuesFromTransaction = (t: Transaction): TransactionFormValues => ({
  category_id: t.category_id,
  description: t.description,
  amount: t.amount,
  transaction_date: t.transaction_date.slice(0, 10),
});

// Returns an error message, or null when valid.
export const validateTransactionForm = (
  v: TransactionFormValues
): string | null => {
  if (v.category_id === "") return "Please select a category";
  if (!v.amount || Number(v.amount) <= 0) return "Please enter a valid amount";
  return null;
};

export const toTransactionPayload = (
  v: TransactionFormValues
): NewTransaction => ({
  category_id: Number(v.category_id),
  description: v.description,
  amount: Number(v.amount),
  transaction_date: v.transaction_date,
});
