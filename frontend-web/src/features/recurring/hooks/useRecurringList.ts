import { useEffect, useState } from "react";
import type { RecurringTransaction } from "@project/shared-types/recurring";
import { getRecurring, updateRecurring } from "../api/recurringApi";
import { sortRecurring, toRecurringItemView } from "../utils/recurringView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The user's recurring items, and the Active switch on each row.
export function useRecurringList() {
  const [items, setItems] = useState<RecurringTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchItems = async () => {
      try {
        const result = await getRecurring();
        if (!ignore) setItems(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load recurring items"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchItems();
    return () => {
      ignore = true;
    };
  }, []);

  // An item was added or edited: put it in sorted position.
  const placeItem = (saved: RecurringTransaction) =>
    setItems((prev) => sortRecurring([...prev.filter((r) => r.id !== saved.id), saved]));

  const removeItem = (id: string) => setItems((prev) => prev.filter((r) => r.id !== id));

  const handleToggleActive = async (item: RecurringTransaction) => {
    if (togglingId !== null) return;

    setTogglingId(item.id);
    setError("");
    try {
      placeItem(await updateRecurring({ id: Number(item.id), active: !item.active }));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update recurring item"));
    } finally {
      setTogglingId(null);
    }
  };

  return {
    items: items.map(toRecurringItemView),
    isEmpty: !isLoading && items.length === 0,
    isLoading,
    togglingId,
    error,
    placeItem,
    removeItem,
    handleToggleActive,
  };
}
