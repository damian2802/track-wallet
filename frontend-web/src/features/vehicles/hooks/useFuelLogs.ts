import { useEffect, useState } from "react";
import type { TransactionCursor } from "@project/shared-types/transactions";
import type { FuelLog } from "@project/shared-types/vehicles";
import { getFuelLogs } from "../api/vehiclesApi";
import { toFuelLogView } from "../utils/vehicleView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The loaded pages, tagged with the car they belong to.
interface LoadedFills {
  vehicleId: string | null;
  logs: FuelLog[];
  cursor: TransactionCursor | null;
  hasMore: boolean;
}

const NO_FILLS: LoadedFills = { vehicleId: null, logs: [], cursor: null, hasMore: false };

// The paginated fills of one car (vehicleId null = no single car selected).
// Changing the car loads its first page; until it arrives the list is empty.
export function useFuelLogs(vehicleId: string | null) {
  const [loaded, setLoaded] = useState<LoadedFills>(NO_FILLS);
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
        const { rows, nextCursor } = await getFuelLogs(vehicleId, null);
        if (!ignore) setLoaded({ vehicleId, logs: rows, cursor: nextCursor, hasMore: nextCursor !== null });
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load fuel fills"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchFirstPage();
    return () => {
      ignore = true;
    };
  }, [vehicleId]);

  // Pages loaded for another car don't count.
  const current = loaded.vehicleId === vehicleId ? loaded : NO_FILLS;

  const loadMore = async () => {
    if (vehicleId === null || isLoading || !current.hasMore) return;

    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await getFuelLogs(vehicleId, current.cursor);
      setLoaded((prev) => ({
        vehicleId,
        logs: [...prev.logs, ...rows],
        cursor: nextCursor,
        hasMore: nextCursor !== null,
      }));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load fuel fills"));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    rows: current.logs.map(toFuelLogView),
    isLoading,
    error,
    canLoadMore: current.hasMore && !isLoading,
    isEmpty: !isLoading && current.logs.length === 0 && error === "",
    loadMore,
  };
}
