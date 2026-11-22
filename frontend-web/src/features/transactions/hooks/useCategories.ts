import { useState } from "react";
import type { Category } from "@project/shared-types/categories";
import { getUserCategories } from "../api/transactionsApi";
import { getErrorMessage } from "../../../lib/getErrorMessage";
import { groupByType } from "../../../shared/utils/categoryTypes";

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  const loadCategories = async () => {
    setError("");
    try {
      setCategories(await getUserCategories());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch categories"));
    }
  };

  return {
    // Grouped by type for the <optgroup>s in the category pickers.
    categoryGroups: groupByType(categories),
    // Picking this category shows the fuel fields (found by key, so a rename is fine).
    fuelCategoryId: categories.find((c) => c.category_key === "FUEL")?.id ?? null,
    // Picking one of these shows Deposit/Withdraw and the Account picker.
    savingCategoryIds: categories.filter((c) => c.category_type === "SAVING").map((c) => c.id),
    error,
    loadCategories,
  };
}
