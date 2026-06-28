import { useCallback, useRef, useState } from "react";
import type { GetUserCategories } from "@project/shared-types";
import { getCategories } from "../api/transactionsApi";

// Categories are fetched on demand (when the user opens a category dropdown or
// starts editing) rather than eagerly on mount. `loadCategories` fetches once;
// repeated calls are no-ops unless the previous attempt failed.
export function useCategories() {
  const [categories, setCategories] = useState<GetUserCategories[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const loadedRef = useRef(false);

  const loadCategories = useCallback(async () => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    setIsLoading(true);
    setError("");
    try {
      const data = await getCategories();
      setCategories(data);
    } catch {
      setError("Failed to load categories");
      loadedRef.current = false; // allow a retry on next trigger
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { categories, isLoading, error, loadCategories };
}
