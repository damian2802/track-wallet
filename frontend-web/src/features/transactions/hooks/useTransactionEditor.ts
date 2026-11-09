import { useState, type ChangeEvent } from "react";
import type { Transaction } from "@project/shared-types";
import { deleteUserTransactions, updateUserTransactions } from "../api/transactionsApi";
import {
  emptyTransactionForm,
  toTransactionPayload,
  validateTransactionForm,
  valuesFromTransaction,
} from "../utils/transactionForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useTransactionEditor(
  placeTransaction: (saved: Transaction) => void,
  removeTransaction: (transactionId: string) => void,
  loadCategories: () => void
) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyTransactionForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleStartEdit = (transaction: Transaction) => {
    setEditingId(transaction.transaction_id);
    setEditForm(valuesFromTransaction(transaction));
    setError("");
    loadCategories();
  };

  const handleEditFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveEdit = async () => {
    if (editingId === null) return;

    const validationError = validateTransactionForm(editForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const updated = await updateUserTransactions({ id: Number(editingId), ...toTransactionPayload(editForm) });
      placeTransaction(updated);
      setEditingId(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update transaction"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    setIsDeleting(true);
    setError("");
    try {
      const deleted = await deleteUserTransactions(transactionId);
      removeTransaction(deleted.transaction_id);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete transaction"));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    editingId,
    setEditingId,
    editForm,
    isSaving,
    isDeleting,
    error,
    handleStartEdit,
    handleEditFormChange,
    handleSaveEdit,
    handleDeleteTransaction,
  };
}
