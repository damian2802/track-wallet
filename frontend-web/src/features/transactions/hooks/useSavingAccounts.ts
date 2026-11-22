import { useEffect, useState } from "react";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { getSavingAccounts } from "../api/transactionsApi";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The user's saving accounts for the Account picker, loaded when the screen opens.
export function useSavingAccounts() {
  const [accounts, setAccounts] = useState<SavingAccount[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchAccounts = async () => {
      try {
        const result = await getSavingAccounts();
        if (!ignore) setAccounts(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load accounts"));
      }
    };

    fetchAccounts();
    return () => {
      ignore = true;
    };
  }, []);

  return { accounts, error };
}
