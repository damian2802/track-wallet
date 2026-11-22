import type { SavingAccount } from "@project/shared-types/savingAccounts";
import type { TransactionFormValues } from "./transactionForm";

// What the saving part of the add/edit form shows, worked out from the picked
// category, the user's accounts and the form values.
export interface SavingFormView {
  /** A SAVING category is picked, so Deposit/Withdraw and Account are shown and sent. */
  isSaving: boolean;
  accountOptions: { value: string; label: string }[];
  /** No account yet: the form links to the Accounts page. */
  noAccounts: boolean;
}

export const directionOptions = [
  { value: "DEPOSIT", label: "Deposit" },
  { value: "WITHDRAW", label: "Withdraw" },
];

/**
 * `editingAccountId` is the account of the saving being edited (null when
 * adding): an archived account stays pickable for its own old transactions.
 */
export const savingFormView = (
  values: TransactionFormValues,
  savingCategoryIds: string[],
  accounts: SavingAccount[],
  editingAccountId: string | null
): SavingFormView => {
  const pickable = accounts.filter((a) => !a.archived || a.id === editingAccountId);

  return {
    isSaving: savingCategoryIds.includes(values.category_id),
    accountOptions: pickable.map((a) => ({ value: a.id, label: a.archived ? `${a.name} (archived)` : a.name })),
    noAccounts: pickable.length === 0,
  };
};
