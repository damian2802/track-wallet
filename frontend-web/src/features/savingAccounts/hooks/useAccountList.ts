import { useEffect, useState } from "react";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { getSavingAccounts } from "../api/savingAccountsApi";
import { sortAccounts, toAccountItem, toAccountStatItems, toTotalStatItems } from "../utils/accountView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The user's saving accounts and which one is shown on the right.
export function useAccountList() {
  const [accounts, setAccounts] = useState<SavingAccount[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchAccounts = async () => {
      try {
        const result = await getSavingAccounts();
        if (ignore) return;
        setAccounts(result);
        setSelectedId(result[0]?.id ?? null);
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

  // An account was added or changed (edit, new value): put it in sorted
  // position, and show a new one.
  const placeAccount = (saved: SavingAccount) => {
    const isNew = !accounts.some((a) => a.id === saved.id);
    setAccounts((prev) => sortAccounts([...prev.filter((a) => a.id !== saved.id), saved]));
    if (isNew) setSelectedId(saved.id);
  };

  const removeAccount = (accountId: string) => {
    const rest = accounts.filter((a) => a.id !== accountId);
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    if (selectedId === accountId) setSelectedId(rest[0]?.id ?? null);
  };

  const selectedAccount = accounts.find((a) => a.id === selectedId) ?? null;

  return {
    accounts,
    items: accounts.map((a) => toAccountItem(a, selectedId)),
    totalItems: toTotalStatItems(accounts),
    setSelectedId,
    selectedAccount,
    selectedAccountId: selectedAccount?.id ?? null,
    selectedItems: selectedAccount ? toAccountStatItems(selectedAccount) : [],
    title: selectedAccount?.name ?? "",
    isEmpty: !isLoading && accounts.length === 0,
    isLoading,
    error,
    placeAccount,
    removeAccount,
  };
}
