import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { NewTransaction } from "../api/transactionsApi";
import {
  emptyTransactionForm,
  toTransactionPayload,
  validateTransactionForm,
  type TransactionFormValues,
} from "../transactionForm";

export interface AddTransactionForm {
  values: TransactionFormValues;
  error: string;
  isSaving: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent) => void;
}

export function useAddTransactionForm(
  onAdd: (payload: NewTransaction) => Promise<void>
): AddTransactionForm {
  const [values, setValues] = useState<TransactionFormValues>(emptyTransactionForm);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateTransactionForm(values);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setIsSaving(true);
    try {
      await onAdd(toTransactionPayload(values));
      setValues(emptyTransactionForm());
    } catch {
      setError("Failed to save transaction");
    } finally {
      setIsSaving(false);
    }
  };

  return { values, error, isSaving, onChange, onSubmit };
}
