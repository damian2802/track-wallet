import { useState } from "react";
import type { Category } from "@project/shared-types";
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
    error,
    loadCategories,
  };
}
