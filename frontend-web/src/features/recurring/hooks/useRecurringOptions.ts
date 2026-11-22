import { useEffect, useState } from "react";
import type { Category } from "@project/shared-types/categories";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { getCategories, getSavingAccounts } from "../api/recurringApi";
import { groupByType } from "../../../shared/utils/categoryTypes";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Categories and saving accounts for the form's pickers, loaded when the screen opens.
export function useRecurringOptions() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<SavingAccount[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchOptions = async () => {
      try {
        const [categoryList, accountList] = await Promise.all([getCategories(), getSavingAccounts()]);
        if (ignore) return;
        setCategories(categoryList);
        setAccounts(accountList);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load categories"));
      }
    };

    fetchOptions();
    return () => {
      ignore = true;
    };
  }, []);

  return {
    // Fuel can't repeat (a fill needs liters and km), so it isn't offered.
    categoryGroups: groupByType(categories.filter((c) => c.category_key !== "FUEL")),
    // Picking one of these shows the Account picker.
    savingCategoryIds: categories.filter((c) => c.category_type === "SAVING").map((c) => c.id),
    accounts,
    error,
  };
}
