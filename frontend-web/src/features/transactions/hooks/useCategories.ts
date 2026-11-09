import { useState } from "react";
import type { GetUserCategories } from "@project/shared-types";
import { getUserCategories } from "../api/transactionsApi";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useCategories() {
  const [categories, setCategories] = useState<GetUserCategories[]>([]);
  const [error, setError] = useState("");

  const loadCategories = async () => {
    setError("");
    try {
      setCategories(await getUserCategories());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch categories"));
    }
  };

  return { categories, error, loadCategories };
}
