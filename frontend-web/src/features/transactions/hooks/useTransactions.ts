import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type { GetUserCategories, Transaction, TransactionCursor } from "@project/shared-types";
import {
  addUserTransactions,
  deleteUserTransactions,
  getTransactions,
  getUserCategories,
  updateUserTransactions,
} from "../api/transactionsApi";
import {
  emptyTransactionForm,
  toTransactionPayload,
  validateTransactionForm,
  valuesFromTransaction,
} from "../transactionForm";

// Matches the backend's hardcoded `LIMIT 20`: a full page means there may be more.
const PAGE_SIZE = 20;

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cursor, setCursor] = useState<TransactionCursor | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<GetUserCategories[]>([]);
  const [addForm, setAddForm] = useState(emptyTransactionForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState(emptyTransactionForm);

  const handleGetTransaction = useCallback(
    async (nextCursor: TransactionCursor | null, replace: boolean) => {
      setIsLoading(true);
      setError("");
      try {
        const { rows, nextCursor: returnedCursor } = await getTransactions(nextCursor);
        const nextRows = Array.isArray(rows) ? rows : [];
        setTransactions((prev) => (replace ? nextRows : [...prev, ...nextRows]));
        setCursor(returnedCursor);
        setHasMore(nextRows.length === PAGE_SIZE);
      } catch {
        setError("Failed to load transactions");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial load.
  useEffect(() => {
    handleGetTransaction(null, true);
  }, [handleGetTransaction]);

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) handleGetTransaction(cursor, false);
  }, [handleGetTransaction, cursor, hasMore, isLoading]);

  const handleGetCategories = async () => {
    try {
      const result = await getUserCategories();
      setCategories(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch categories");
    }
  };

  const handleAddFormChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setAddForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEditFormChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddTransactions = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateTransactionForm(addForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await addUserTransactions(toTransactionPayload(addForm));
      await handleGetTransaction(null, true);
      setAddForm(emptyTransactionForm());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add transaction");
    } finally {
      setIsLoading(false);
    }
  };

  const startEdit = (transaction: Transaction) => {
    setEditingId(transaction.transaction_id);
    setEditForm(valuesFromTransaction(transaction));
    setError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(emptyTransactionForm());
  };

  const saveEdit = async () => {
    if (editingId === null) return;

    const validationError = validateTransactionForm(editForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await updateUserTransactions({
        id: String(editingId),
        ...toTransactionPayload(editForm),
      });

      await handleGetTransaction(null, true);
      cancelEdit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update transaction");
    } finally {
      setIsLoading(false);
    }
  };

  const removeTransaction = async (transactionId: number) => {
    setIsLoading(true);
    setError("");

    try {
      await deleteUserTransactions(transactionId);
      await handleGetTransaction(null, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete transaction");
    } finally {
      setIsLoading(false);
    }
  };



  return {
    transactions,
    isLoading,
    error,
    hasMore,
    loadMore,

    categories,
    handleGetCategories,

    addForm,
    handleAddFormChange,
    handleAddTransactions,
    editor: {
      editingId,
      values: editForm,
      isSaving: isLoading,
      startEdit,
      onChange: handleEditFormChange,
      save: saveEdit,
      cancel: cancelEdit,
      remove: removeTransaction,
    },
  };
}
