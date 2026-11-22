import { useEffect, useState } from "react";
import type { Category } from "@project/shared-types/categories";
import { getUserCategories } from "../api/transactionsApi";
import { getErrorMessage } from "../../../lib/getErrorMessage";
import { groupByType } from "../../../shared/utils/categoryTypes";

// The user's categories, loaded when the screen opens (the filter bar needs
// their names) and again when a category picker gets focus.
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchCategories = async () => {
      try {
        const result = await getUserCategories();
        if (!ignore) setCategories(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to fetch categories"));
      }
    };

    fetchCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const loadCategories = async () => {
    setError("");
    try {
      setCategories(await getUserCategories());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch categories"));
    }
  };

  return {
    categories,
    // Grouped by type for the <optgroup>s in the category pickers.
    categoryGroups: groupByType(categories),
    // Picking this category shows the fuel fields (found by key, so a rename is fine).
    fuelCategoryId: categories.find((c) => c.category_key === "FUEL")?.id ?? null,
    // Picking this one asks for the car (found by key, so a rename is fine).
    maintenanceCategoryId: categories.find((c) => c.category_key === "MAINTENANCE")?.id ?? null,
    // Picking one of these shows Deposit/Withdraw and the Account picker.
    savingCategoryIds: categories.filter((c) => c.category_type === "SAVING").map((c) => c.id),
    error,
    loadCategories,
  };
}
