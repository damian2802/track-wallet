import type { Transaction } from "@project/shared-types";
import { formatAmount } from "../../../shared/utils/format";
import { CATEGORY_TYPE_TEXT_CLASS } from "../../../shared/utils/categoryTypes";

// A transaction with its display values ready to render.
export interface TransactionView extends Transaction {
  dateLabel: string;
  categoryLabel: string;
  descriptionLabel: string;
  amountLabel: string;
  amountClass: string;
}

export const toTransactionView = (t: Transaction): TransactionView => ({
  ...t,
  dateLabel: t.transaction_date.slice(0, 10),
  categoryLabel: t.category_name ?? "—",
  descriptionLabel: t.description || "—",
  amountLabel: formatAmount(t.amount),
  amountClass: t.category_type ? CATEGORY_TYPE_TEXT_CLASS[t.category_type] : "",
});

// Same order as the backend: transaction_date DESC, id DESC.
const comesBefore = (a: Transaction, b: Transaction) => {
  const dateDiff = Date.parse(a.transaction_date) - Date.parse(b.transaction_date);
  if (dateDiff !== 0) return dateDiff > 0;
  return Number(a.transaction_id) > Number(b.transaction_id);
};

// Puts a saved transaction at its sorted position. If it sorts after the last
// loaded row while more pages exist, it's left out: paging will load it later.
export const placeInList = (list: Transaction[], saved: Transaction, hasMore: boolean) => {
  const rest = list.filter((t) => t.transaction_id !== saved.transaction_id);
  const index = rest.findIndex((t) => comesBefore(saved, t));

  if (index === -1) return hasMore ? rest : [...rest, saved];
  return [...rest.slice(0, index), saved, ...rest.slice(index)];
};
