import { useEffect, useState } from "react";
import type { TransactionCursor } from "@project/shared-types/transactions";
import { getErrorMessage } from "../../../lib/getErrorMessage";

type FetchPage<T> = (vehicleId: string, cursor: TransactionCursor | null) => Promise<{ rows: T[]; nextCursor: TransactionCursor | null }>;

// The loaded pages, tagged with the car they belong to.
interface Loaded<T> {
  vehicleId: string | null;
  rows: T[];
  cursor: TransactionCursor | null;
  hasMore: boolean;
}

/**
 * A car's paginated history (fills or maintenance), for one car at a time
 * (vehicleId null = no single car selected). Changing the car loads its first
 * page; until it arrives the list is empty. `fetchPage` must be a stable
 * (module-level) function.
 */
export function useCarLogs<T, V>(
  vehicleId: string | null,
  fetchPage: FetchPage<T>,
  toView: (row: T) => V,
  errorLabel: string
) {
  const [loaded, setLoaded] = useState<Loaded<T>>({ vehicleId: null, rows: [], cursor: null, hasMore: false });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (vehicleId === null) return;

    // Ignore the first page of a car that's no longer selected.
    let ignore = false;

    const fetchFirstPage = async () => {
      try {
        setIsLoading(true);
        setError("");
        const { rows, nextCursor } = await fetchPage(vehicleId, null);
        if (!ignore) setLoaded({ vehicleId, rows, cursor: nextCursor, hasMore: nextCursor !== null });
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, errorLabel));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchFirstPage();
    return () => {
      ignore = true;
    };
  }, [vehicleId, fetchPage, errorLabel]);

  // Pages loaded for another car don't count.
  const current: Loaded<T> =
    loaded.vehicleId === vehicleId ? loaded : { vehicleId, rows: [], cursor: null, hasMore: false };

  const loadMore = async () => {
    if (vehicleId === null || isLoading || !current.hasMore) return;

    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await fetchPage(vehicleId, current.cursor);
      setLoaded((prev) => ({ vehicleId, rows: [...prev.rows, ...rows], cursor: nextCursor, hasMore: nextCursor !== null }));
    } catch (err) {
      setError(getErrorMessage(err, errorLabel));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    rows: current.rows.map(toView),
    isLoading,
    error,
    canLoadMore: current.hasMore && !isLoading,
    isEmpty: !isLoading && current.rows.length === 0 && error === "",
    loadMore,
  };
}
