import { useEffect, useState } from "react";
import type { Transaction, TransactionCursor } from "@project/shared-types/transactions";
import { getAccountTransactions } from "../api/savingAccountsApi";
import { toAccountTransactionView } from "../utils/accountView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The loaded pages, tagged with the account they belong to.
interface LoadedTransactions {
  accountId: string | null;
  transactions: Transaction[];
  cursor: TransactionCursor | null;
  hasMore: boolean;
}

const NONE: LoadedTransactions = { accountId: null, transactions: [], cursor: null, hasMore: false };

// The paginated deposits and withdrawals of one account. They're added and
// edited on the Transactions screen, so this list is only read here.
export function useAccountTransactions(accountId: string | null) {
  const [loaded, setLoaded] = useState<LoadedTransactions>(NONE);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (accountId === null) return;

    let ignore = false;

    const fetchFirstPage = async () => {
      try {
        setIsLoading(true);
        setError("");
        const { rows, nextCursor } = await getAccountTransactions(accountId, null);
        if (!ignore) setLoaded({ accountId, transactions: rows, cursor: nextCursor, hasMore: nextCursor !== null });
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load transactions"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchFirstPage();
    return () => {
      ignore = true;
    };
  }, [accountId]);

  const current = loaded.accountId === accountId ? loaded : NONE;

  const loadMore = async () => {
    if (accountId === null || isLoading || !current.hasMore) return;

    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await getAccountTransactions(accountId, current.cursor);
      setLoaded((prev) => ({
        accountId,
        transactions: [...prev.transactions, ...rows],
        cursor: nextCursor,
        hasMore: nextCursor !== null,
      }));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load transactions"));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    rows: current.transactions.map(toAccountTransactionView),
    isLoading,
    error,
    canLoadMore: current.hasMore && !isLoading,
    isEmpty: !isLoading && current.transactions.length === 0 && error === "",
    loadMore,
  };
}
