import { useEffect, useRef, useState } from "react";
import type {
  Transaction,
  TransactionCursor,
  TransactionFilters,
  TransactionSummary,
} from "@project/shared-types/transactions";
import { getTransactions } from "../api/transactionsApi";
import { placeInList, toTransactionView, withTripKm } from "../utils/transactionView";
import { adjustSummary, hasAnyFilter, matchesFilters, summaryLabel } from "../utils/transactionFilters";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The paginated, filtered transaction list. Changing the filters starts over
// from the first page. Other hooks change it through placeTransaction /
// removeTransaction / setFuelTripKm, passed in by the layout.
export function useTransactions(filters: TransactionFilters) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [cursor, setCursor] = useState<TransactionCursor | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  // Bumped on every filter change, so a page for old filters arriving late is dropped.
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;

    const fetchFirstPage = async () => {
      setTransactions([]);
      setSummary(null);
      setCursor(null);
      setHasMore(true);
      setIsLoading(true);
      setError("");
      try {
        const page = await getTransactions(null, filters);
        if (id !== requestId.current) return;
        setTransactions(page.rows);
        setSummary(page.summary);
        setCursor(page.nextCursor);
        setHasMore(page.nextCursor !== null);
      } catch (err) {
        if (id === requestId.current) setError(getErrorMessage(err, "Failed to load transactions"));
      } finally {
        if (id === requestId.current) setIsLoading(false);
      }
    };

    fetchFirstPage();
  }, [filters]);

  const loadMore = async () => {
    if (isLoading || !hasMore || cursor === null) return;

    const id = requestId.current;
    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await getTransactions(cursor, filters);
      if (id !== requestId.current) return;
      setTransactions((prev) => [...prev, ...rows]);
      setCursor(nextCursor);
      setHasMore(nextCursor !== null);
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err, "Failed to load transactions"));
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  };

  // A saved transaction goes in (or back) only when it still matches the
  // filters; the summary follows, without a refetch.
  const placeTransaction = (saved: Transaction) => {
    const before = transactions.find((t) => t.transaction_id === saved.transaction_id) ?? null;
    const matches = matchesFilters(saved, filters);
    setTransactions((prev) =>
      matches ? placeInList(prev, saved, hasMore) : prev.filter((t) => t.transaction_id !== saved.transaction_id)
    );
    setSummary((prev) => {
      if (prev === null) return prev;
      const withoutOld = before ? adjustSummary(prev, before, -1) : prev;
      return matches ? adjustSummary(withoutOld, saved, 1) : withoutOld;
    });
  };

  const removeTransaction = (transactionId: string) => {
    const removed = transactions.find((t) => t.transaction_id === transactionId);
    setTransactions((prev) => prev.filter((t) => t.transaction_id !== transactionId));
    if (removed) setSummary((prev) => (prev === null ? prev : adjustSummary(prev, removed, -1)));
  };

  // The backend saved `tripKm` onto this (previous) fill along with a new fill.
  const setFuelTripKm = (transactionId: string, tripKm: number) =>
    setTransactions((prev) => prev.map((t) => withTripKm(t, transactionId, tripKm)));

  const isFiltered = hasAnyFilter(filters);

  return {
    rows: transactions.map(toTransactionView),
    isLoading,
    error,
    summaryLabel: summary ? summaryLabel(summary) : "",
    canLoadMore: hasMore && !isLoading && cursor !== null,
    showEndOfList: !isLoading && !hasMore && transactions.length > 0,
    emptyLabel:
      !isLoading && !error && transactions.length === 0
        ? isFiltered
          ? "No transactions match these filters."
          : "No transactions yet. Add your first one below."
        : "",
    loadMore,
    placeTransaction,
    removeTransaction,
    setFuelTripKm,
  };
}
