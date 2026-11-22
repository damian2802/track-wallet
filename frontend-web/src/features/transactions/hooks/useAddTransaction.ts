import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Transaction } from "@project/shared-types/transactions";
import type { Vehicle } from "@project/shared-types/vehicles";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { addUserTransactions } from "../api/transactionsApi";
import { emptyTransactionForm, toTransactionPayload, validateTransactionForm } from "../utils/transactionForm";
import { fuelFormView } from "../utils/fuelForm";
import { maintenanceFormView } from "../utils/maintenanceForm";
import { savingFormView } from "../utils/savingForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

export function useAddTransaction(
  placeTransaction: (saved: Transaction) => void,
  setFuelTripKm: (transactionId: string, tripKm: number) => void,
  loadVehicles: () => void,
  fuelCategoryId: string | null,
  vehicles: Vehicle[],
  savingCategoryIds: string[],
  accounts: SavingAccount[],
  maintenanceCategoryId: string | null
) {
  const [addForm, setAddForm] = useState(emptyTransactionForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fuel = fuelFormView(addForm, fuelCategoryId, vehicles, null, false);
  const saving = savingFormView(addForm, savingCategoryIds, accounts, null);
  const maintenance = maintenanceFormView(addForm, maintenanceCategoryId, vehicles, null);

  const handleAddFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const isCheckbox = e.target instanceof HTMLInputElement && e.target.type === "checkbox";
    const next = isCheckbox ? (e.target as HTMLInputElement).checked : value;
    setAddForm((prev) => ({ ...prev, [name]: next }));
  };

  const handleAddTransaction = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateTransactionForm(addForm, fuel, saving, maintenance);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const payload = toTransactionPayload(addForm, fuel, saving, maintenance);
      const created = await addUserTransactions(payload);
      placeTransaction(created);
      if (payload.fuel?.previous_trip_km !== undefined && fuel.previousFillId) {
        setFuelTripKm(fuel.previousFillId, payload.fuel.previous_trip_km);
      }
      if (payload.fuel || payload.maintenance) loadVehicles();
      setAddForm(emptyTransactionForm());
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add transaction"));
    } finally {
      setIsSaving(false);
    }
  };

  return { addForm, fuel, saving, maintenance, isSaving, error, handleAddFormChange, handleAddTransaction };
}
