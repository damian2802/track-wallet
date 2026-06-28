import { useCallback, useMemo, useRef } from "react";
import type { Transaction } from "@project/shared-types";
import { useTransactions } from "./useTransactions";
import { useCategories } from "./useCategories";
import { useInfiniteScroll } from "./useInfiniteScroll";
import { useAddTransactionForm } from "./useAddTransactionForm";
import { useTransactionEditor } from "./useTransactionEditor";

// Single entry point for the Transactions page: composes the data, pagination,
// add-form and inline-editor hooks so the view components stay presentational.
export function useTransactionsManager() {
  const {
    transactions,
    isLoading,
    error,
    hasMore,
    loadMore,
    addTransaction,
    editTransaction,
    removeTransaction,
  } = useTransactions();
  const { categories, loadCategories } = useCategories();

  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useInfiniteScroll(loadMore, hasMore && !isLoading, scrollRef);

  const handleDelete = useCallback(
    (id: number) => {
      if (window.confirm("Delete this transaction?")) removeTransaction(id);
    },
    [removeTransaction]
  );

  const addForm = useAddTransactionForm(addTransaction);
  const baseEditor = useTransactionEditor(editTransaction, handleDelete);

  // Load categories on demand: when a row opens for editing, so its dropdown
  // is populated. (The add form loads them on dropdown focus.)
  const editor = useMemo(
    () => ({
      ...baseEditor,
      startEdit: (t: Transaction) => {
        loadCategories();
        baseEditor.startEdit(t);
      },
    }),
    [baseEditor, loadCategories]
  );

  return {
    transactions,
    isLoading,
    error,
    hasMore,
    categories,
    loadCategories,
    scrollRef,
    sentinelRef,
    addForm,
    editor,
  };
}
