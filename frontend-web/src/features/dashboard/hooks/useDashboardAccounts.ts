import { useEffect, useState } from "react";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { getSavingAccounts } from "../api/dashboardApi";
import { toAccountItem, toTotalStatItems } from "../../savingAccounts/utils/accountView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The Accounts section: totals and each active account. Values aren't per
// month, so this loads once and ignores the month filter.
export function useDashboardAccounts() {
  const [accounts, setAccounts] = useState<SavingAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchAccounts = async () => {
      try {
        const result = await getSavingAccounts();
        if (!ignore) setAccounts(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load accounts"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchAccounts();
    return () => {
      ignore = true;
    };
  }, []);

  const active = accounts.filter((a) => !a.archived);

  return {
    totalItems: toTotalStatItems(accounts),
    items: active.map((a) => toAccountItem(a, null)),
    // Hidden until the user has an account (the page itself explains how to add one).
    hasAccounts: active.length > 0,
    isLoading,
    error,
  };
}
