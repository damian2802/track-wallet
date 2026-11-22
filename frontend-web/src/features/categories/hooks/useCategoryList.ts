import { useEffect, useState } from "react";
import type { Category, DeleteCategoryResponse } from "@project/shared-types/categories";
import { getCategories } from "../api/categoriesApi";
import { applyDeletion, placeInList, toCategoryGroups } from "../utils/categoryView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The user's categories. Other hooks change it through placeCategory /
// removeCategory, passed in by the layout.
export function useCategoryList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Ignore a response that arrives after the screen has unmounted.
    let ignore = false;

    const loadCategories = async () => {
      try {
        const result = await getCategories();
        if (!ignore) setCategories(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load categories"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    loadCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const placeCategory = (saved: Category) => setCategories((prev) => placeInList(prev, saved));

  const removeCategory = (deleted: DeleteCategoryResponse) =>
    setCategories((prev) => applyDeletion(prev, deleted));

  return {
    categories,
    groups: toCategoryGroups(categories),
    isLoading,
    error,
    placeCategory,
    removeCategory,
  };
}
