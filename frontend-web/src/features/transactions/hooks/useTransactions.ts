import { useCallback, useEffect, useState } from "react";
import type { Transaction, TransactionCursor } from "@project/shared-types";
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
  type EditTransaction,
  type NewTransaction,
} from "../api/transactionsApi";

// Matches the backend's hardcoded `LIMIT 20`: a full page means there may be more.
const PAGE_SIZE = 20;

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<TransactionCursor | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchPage = useCallback(
    async (nextCursor: TransactionCursor | null, replace: boolean) => {
      setIsLoading(true);
      setError("");
      try {
        const { rows, nextCursor: returnedCursor } = await getTransactions(nextCursor);
        setTransactions((prev) => (replace ? rows : [...prev, ...rows]));
        setCursor(returnedCursor);
        setHasMore(rows.length === PAGE_SIZE);
      } catch {
        setError("Failed to load transactions");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial load.
  useEffect(() => {
    fetchPage(null, true);
  }, [fetchPage]);

  const refresh = useCallback(() => fetchPage(null, true), [fetchPage]);

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) fetchPage(cursor, false);
  }, [fetchPage, cursor, hasMore, isLoading]);

  // Mutations refresh from the top so ordering and the cursor stay consistent.
  const addTransaction = useCallback(
    async (payload: NewTransaction) => {
      await createTransaction(payload);
      await refresh();
    },
    [refresh]
  );

  const editTransaction = useCallback(
    async (id: number, payload: EditTransaction) => {
      await updateTransaction(id, payload);
      await refresh();
    },
    [refresh]
  );

  const removeTransaction = useCallback(
    async (id: number) => {
      await deleteTransaction(id);
      await refresh();
    },
    [refresh]
  );

  return {
    transactions,
    isLoading,
    error,
    hasMore,
    loadMore,
    refresh,
    addTransaction,
    editTransaction,
    removeTransaction,
  };
}
