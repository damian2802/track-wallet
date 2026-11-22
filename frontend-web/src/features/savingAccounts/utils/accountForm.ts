import {
  SAVING_ACCOUNT_NAME_MAX_LENGTH,
  SAVING_ACCOUNT_TYPES,
  type AddSavingAccountDto,
  type SavingAccount,
  type SavingAccountType,
} from "@project/shared-types/savingAccounts";

// UI-only shape for the add/edit account form.
export interface AccountFormValues {
  name: string;
  account_type: SavingAccountType;
}

export const ACCOUNT_TYPE_LABELS: Record<SavingAccountType, string> = {
  SAVINGS: "Savings",
  INVESTMENT: "Investment",
};

export const accountTypeOptions = SAVING_ACCOUNT_TYPES.map((value) => ({ value, label: ACCOUNT_TYPE_LABELS[value] }));

export const emptyAccountForm = (): AccountFormValues => ({ name: "", account_type: "INVESTMENT" });

export const valuesFromAccount = (a: SavingAccount): AccountFormValues => ({
  name: a.name,
  account_type: a.account_type,
});

// Returns an error message, or null when valid. Same rules as the backend.
export const validateAccountForm = (v: AccountFormValues): string | null => {
  const name = v.name.trim();
  if (name.length === 0) return "Please enter a name";
  if (name.length > SAVING_ACCOUNT_NAME_MAX_LENGTH) {
    return `Name must be at most ${SAVING_ACCOUNT_NAME_MAX_LENGTH} characters`;
  }
  return null;
};

export const toAccountPayload = (v: AccountFormValues): AddSavingAccountDto => ({
  name: v.name.trim(),
  account_type: v.account_type,
});

// UI-only shape for the "Update value" form.
export interface ValuationFormValues {
  valuation_date: string;
  value: string;
}

const today = () => new Date().toISOString().slice(0, 10);

export const emptyValuationForm = (): ValuationFormValues => ({ valuation_date: today(), value: "" });

export const validateValuationForm = (v: ValuationFormValues): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.valuation_date)) return "Please pick a date";
  if (v.valuation_date > today()) return "The date can't be in the future";
  const value = Number(v.value);
  if (v.value === "" || !Number.isFinite(value) || value < 0) return "Please enter what the account is worth";
  return null;
};
