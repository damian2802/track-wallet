import { useState, type ChangeEvent, type FormEvent } from "react";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { addSavingAccount, deleteSavingAccount, updateSavingAccount } from "../api/savingAccountsApi";
import {
  accountTypeOptions,
  emptyAccountForm,
  toAccountPayload,
  validateAccountForm,
  valuesFromAccount,
} from "../utils/accountForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Add/edit dialog, with archive and delete for an existing account.
// `editing` is null when adding a new account.
export function useAccountEditor(
  placeAccount: (saved: SavingAccount) => void,
  removeAccount: (accountId: string) => void
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<SavingAccount | null>(null);
  const [form, setForm] = useState(emptyAccountForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleStartAdd = () => {
    setEditing(null);
    setForm(emptyAccountForm());
    setError("");
    setIsOpen(true);
  };

  const handleStartEdit = (account: SavingAccount) => {
    setEditing(account);
    setForm(valuesFromAccount(account));
    setError("");
    setIsOpen(true);
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveAccount = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateAccountForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const payload = toAccountPayload(form);
      const saved = editing
        ? await updateSavingAccount({ id: Number(editing.id), ...payload })
        : await addSavingAccount(payload);
      placeAccount(saved);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save account"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editing) return;

    setIsSaving(true);
    setError("");
    try {
      placeAccount(await updateSavingAccount({ id: Number(editing.id), archived: !editing.archived }));
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update account"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!editing) return;

    setIsSaving(true);
    setError("");
    try {
      const deleted = await deleteSavingAccount(editing.id);
      removeAccount(deleted.account_id);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete account"));
    } finally {
      setIsSaving(false);
    }
  };

  const count = editing?.transaction_count ?? 0;

  return {
    isOpen,
    setIsOpen,
    form,
    isSaving,
    error,
    title: editing ? "Edit account" : "Add account",
    submitLabel: editing ? "Save" : "Add",
    accountTypeOptions,
    isEditing: editing !== null,
    archiveLabel: editing?.archived ? "Unarchive" : "Archive",
    archiveHint: editing?.archived
      ? "Archived accounts are hidden from the transaction form and left out of net worth."
      : "Archive an account you closed: it's hidden from the transaction form, its history stays.",
    canDelete: editing !== null && count === 0,
    deleteHint: count > 0 ? `This account has ${count} transaction${count === 1 ? "" : "s"}, so it can only be archived.` : "",
    handleStartAdd,
    handleStartEdit,
    handleFormChange,
    handleSaveAccount,
    handleToggleArchive,
    handleDeleteAccount,
  };
}
