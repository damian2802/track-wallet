import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type {
  AccountValuation,
  SavingAccount,
  ValuationCursor,
} from "@project/shared-types/savingAccounts";
import { addValuation, deleteValuation, getValuations } from "../api/savingAccountsApi";
import { emptyValuationForm, validateValuationForm } from "../utils/accountForm";
import { toValuationView } from "../utils/accountView";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// The loaded pages, tagged with the account they belong to.
interface LoadedValues {
  accountId: string | null;
  values: AccountValuation[];
  cursor: ValuationCursor | null;
  hasMore: boolean;
}

const NO_VALUES: LoadedValues = { accountId: null, values: [], cursor: null, hasMore: false };

// Same order as the backend: valuation_date DESC, id DESC.
const comesBefore = (a: AccountValuation, b: AccountValuation) =>
  a.valuation_date !== b.valuation_date ? a.valuation_date > b.valuation_date : Number(a.id) > Number(b.id);

// Puts a new value at its sorted position; one older than every loaded value
// while more pages exist is left for paging to load.
const placeValuation = (list: AccountValuation[], saved: AccountValuation, hasMore: boolean) => {
  const index = list.findIndex((v) => comesBefore(saved, v));
  if (index === -1) return hasMore ? list : [...list, saved];
  return [...list.slice(0, index), saved, ...list.slice(index)];
};

// The values typed in for one account (paginated), with the "Update value"
// form. Every change returns the account's new numbers, which go to placeAccount.
export function useValuations(accountId: string | null, placeAccount: (saved: SavingAccount) => void) {
  const [loaded, setLoaded] = useState<LoadedValues>(NO_VALUES);
  const [form, setForm] = useState(emptyValuationForm);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (accountId === null) return;

    // Ignore the first page of an account that's no longer selected.
    let ignore = false;

    const fetchFirstPage = async () => {
      try {
        setIsLoading(true);
        setError("");
        const { rows, nextCursor } = await getValuations(accountId, null);
        if (!ignore) setLoaded({ accountId, values: rows, cursor: nextCursor, hasMore: nextCursor !== null });
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load values"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchFirstPage();
    return () => {
      ignore = true;
    };
  }, [accountId]);

  // Pages loaded for another account don't count.
  const current = loaded.accountId === accountId ? loaded : NO_VALUES;

  const loadMore = async () => {
    if (accountId === null || isLoading || !current.hasMore) return;

    setIsLoading(true);
    setError("");
    try {
      const { rows, nextCursor } = await getValuations(accountId, current.cursor);
      setLoaded((prev) => ({
        accountId,
        values: [...prev.values, ...rows],
        cursor: nextCursor,
        hasMore: nextCursor !== null,
      }));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load values"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddValuation = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (accountId === null) return;

    const validationError = validateValuationForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const { valuation, account } = await addValuation(accountId, form.valuation_date, Number(form.value));
      setLoaded((prev) =>
        prev.accountId === accountId ? { ...prev, values: placeValuation(prev.values, valuation, prev.hasMore) } : prev
      );
      placeAccount(account);
      setForm(emptyValuationForm());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save value"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteValuation = async (valuationId: string) => {
    if (accountId === null) return;

    setIsSaving(true);
    setError("");
    try {
      const deleted = await deleteValuation(accountId, valuationId);
      setLoaded((prev) => ({ ...prev, values: prev.values.filter((v) => v.id !== deleted.valuation_id) }));
      placeAccount(deleted.account);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete value"));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    rows: current.values.map(toValuationView),
    form,
    isLoading,
    isSaving,
    error,
    canLoadMore: current.hasMore && !isLoading,
    isEmpty: !isLoading && current.values.length === 0 && error === "",
    loadMore,
    handleFormChange,
    handleAddValuation,
    handleDeleteValuation,
  };
}
