import { useState } from "react";
import type { GetUserCategories } from "@project/shared-types";
import { getUserCategories } from "../api/transactionsApi";

export function useCategories() {
  const [categories, setCategories] = useState<GetUserCategories[]>([]);
  const [error, setError] = useState("");

  const loadCategories = async () => {
    setError("");
    try {
      setCategories(await getUserCategories());
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to fetch categories");
    }
  };

  return { categories, error, loadCategories };
}
