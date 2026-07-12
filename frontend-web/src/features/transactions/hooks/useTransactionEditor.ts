import type { ChangeEvent } from "react";
import type { Transaction } from "@project/shared-types";
import type { TransactionFormValues } from "../transactionForm";

export interface TransactionEditor {
  editingId: number | null;
  values: TransactionFormValues;
  isSaving: boolean;
  startEdit: (transaction: Transaction) => void;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  save: () => void;
  cancel: () => void;
  remove: (transactionId: number) => void;
}
