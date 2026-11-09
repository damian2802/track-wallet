import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Transaction } from "@project/shared-types";
import { addUserTransactions } from "../api/transactionsApi";
import { emptyTransactionForm, toTransactionPayload, validateTransactionForm } from "../utils/transactionForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useAddTransaction(placeTransaction: (saved: Transaction) => void) {
  const [addForm, setAddForm] = useState(emptyTransactionForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleAddFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAddForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddTransaction = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateTransactionForm(addForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const created = await addUserTransactions(toTransactionPayload(addForm));
      placeTransaction(created);
      setAddForm(emptyTransactionForm());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add transaction"));
    } finally {
      setIsSaving(false);
    }
  };

  return { addForm, isSaving, error, handleAddFormChange, handleAddTransaction };
}
