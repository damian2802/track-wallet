import { useState } from "react";
import type { ChangeEvent } from "react";
import type { Transaction } from "@project/shared-types";
import type { EditTransaction } from "../api/transactionsApi";
import {
  emptyTransactionForm,
  toTransactionPayload,
  valuesFromTransaction,
  type TransactionFormValues,
} from "../transactionForm";

export interface TransactionEditor {
  // id of the row currently being edited, or null when none.
  editingId: number | null;
  values: TransactionFormValues;
  isSaving: boolean;
  startEdit: (t: Transaction) => void;
  cancel: () => void;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  save: () => void;
  remove: (id: number) => void;
}

// Holds the "edit a single row inline" state. Only one row is editable at a time.
export function useTransactionEditor(
  onSave: (id: number, payload: EditTransaction) => Promise<void>,
  onDelete: (id: number) => void
): TransactionEditor {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [values, setValues] = useState<TransactionFormValues>(emptyTransactionForm);
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = (t: Transaction) => {
    setValues(valuesFromTransaction(t));
    setEditingId(t.transaction_id);
  };

  const cancel = () => setEditingId(null);

  const onChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const save = async () => {
    if (editingId === null) return;
    setIsSaving(true);
    try {
      await onSave(editingId, toTransactionPayload(values));
      setEditingId(null);
    } finally {
      setIsSaving(false);
    }
  };

  return { editingId, values, isSaving, startEdit, cancel, onChange, save, remove: onDelete };
}
