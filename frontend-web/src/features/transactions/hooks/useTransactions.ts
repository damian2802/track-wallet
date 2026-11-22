import { useState } from "react";
import type { Transaction, TransactionCursor } from "@project/shared-types/transactions";
import { getTransactions } from "../api/transactionsApi";
import { placeInList, toTransactionView, withTripKm } from "../utils/transactionView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The paginated transaction list. Other hooks change it through
// placeTransaction / removeTransaction / setFuelTripKm, passed in by the layout.
export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<TransactionCursor | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const loadMore = async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await getTransactions(cursor);
      setTransactions((prev) => [...prev, ...rows]);
      setCursor(nextCursor);
      setHasMore(nextCursor !== null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load transactions"));
    } finally {
      setIsLoading(false);
    }
  };

  const placeTransaction = (saved: Transaction) =>
    setTransactions((prev) => placeInList(prev, saved, hasMore));

  const removeTransaction = (transactionId: string) =>
    setTransactions((prev) => prev.filter((t) => t.transaction_id !== transactionId));

  // The backend saved `tripKm` onto this (previous) fill along with a new fill.
  const setFuelTripKm = (transactionId: string, tripKm: number) =>
    setTransactions((prev) => prev.map((t) => withTripKm(t, transactionId, tripKm)));

  return {
    rows: transactions.map(toTransactionView),
    isLoading,
    error,
    canLoadMore: hasMore && !isLoading,
    showEndOfList: !isLoading && !hasMore && transactions.length > 0,
    loadMore,
    placeTransaction,
    removeTransaction,
    setFuelTripKm,
  };
}
