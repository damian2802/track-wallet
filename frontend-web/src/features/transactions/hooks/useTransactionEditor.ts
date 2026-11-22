import { useState, type ChangeEvent } from "react";
import type { Transaction } from "@project/shared-types/transactions";
import type { Vehicle } from "@project/shared-types/vehicles";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { deleteUserTransactions, updateUserTransactions } from "../api/transactionsApi";
import {
  emptyTransactionForm,
  toTransactionPayload,
  validateTransactionForm,
  valuesFromTransaction,
} from "../utils/transactionForm";
import { fuelFormView } from "../utils/fuelForm";
import { maintenanceFormView } from "../utils/maintenanceForm";
import { savingFormView } from "../utils/savingForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useTransactionEditor(
  placeTransaction: (saved: Transaction) => void,
  removeTransaction: (transactionId: string) => void,
  loadCategories: () => void,
  loadVehicles: () => void,
  fuelCategoryId: string | null,
  vehicles: Vehicle[],
  savingCategoryIds: string[],
  accounts: SavingAccount[],
  maintenanceCategoryId: string | null
) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editForm, setEditForm] = useState(emptyTransactionForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  const fuel = fuelFormView(editForm, fuelCategoryId, vehicles, editing?.fuel?.vehicle_id ?? null, true);
  const saving = savingFormView(editForm, savingCategoryIds, accounts, editing?.saving?.account_id ?? null);
  const maintenance = maintenanceFormView(editForm, maintenanceCategoryId, vehicles, editing?.maintenance?.vehicle_id ?? null);

  const handleStartEdit = (transaction: Transaction) => {
    setEditing(transaction);
    setEditForm(valuesFromTransaction(transaction));
    setError("");
    loadCategories();
  };

  const handleEditFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const isCheckbox = e.target instanceof HTMLInputElement && e.target.type === "checkbox";
    const next = isCheckbox ? (e.target as HTMLInputElement).checked : value;
    setEditForm((prev) => ({ ...prev, [name]: next }));
  };

  const handleSaveEdit = async () => {
    if (editing === null) return;

    const validationError = validateTransactionForm(editForm, fuel, saving, maintenance);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const updated = await updateUserTransactions({
        id: Number(editing.transaction_id),
        ...toTransactionPayload(editForm, fuel, saving, maintenance),
      });
      placeTransaction(updated);
      if (updated.fuel || editing.fuel || updated.maintenance || editing.maintenance) loadVehicles();
      setEditing(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update transaction"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTransaction = async (transaction: Transaction) => {
    setIsDeleting(true);
    setError("");
    try {
      const deleted = await deleteUserTransactions(transaction.transaction_id);
      removeTransaction(deleted.transaction_id);
      if (transaction.fuel || transaction.maintenance) loadVehicles();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete transaction"));
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    editingId: editing?.transaction_id ?? null,
    setEditing,
    editForm,
    fuel,
    saving,
    maintenance,
    isSaving,
    isDeleting,
    error,
    handleStartEdit,
    handleEditFormChange,
    handleSaveEdit,
    handleDeleteTransaction,
  };
}
