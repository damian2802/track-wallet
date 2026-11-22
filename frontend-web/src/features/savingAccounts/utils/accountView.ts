import type { Transaction } from "@project/shared-types/transactions";
import type { AccountValuation, SavingAccount } from "@project/shared-types/savingAccounts";
import type { StatItem } from "../../../shared/components/StatCards";
import { formatAmount } from "../../../shared/utils/format";
import { ACCOUNT_TYPE_LABELS } from "./accountForm";

// Same order as the backend: active accounts first, then by name.
export const sortAccounts = (accounts: SavingAccount[]) =>
  [...accounts].sort(
    (a, b) =>
      Number(a.archived) - Number(b.archived) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
      Number(a.id) - Number(b.id)
  );

const signed = (n: number) => (n > 0 ? `+ ${formatAmount(n)}` : n < 0 ? `− ${formatAmount(-n)}` : formatAmount(0));
const pct = (n: number | null) => (n === null ? "" : `${n > 0 ? "+" : ""}${n.toFixed(2)}%`);
const gainClass = (n: number) => (n > 0 ? "text-success" : n < 0 ? "text-danger" : "text-muted");

export interface AccountItem {
  account: SavingAccount;
  id: string;
  name: string;
  summary: string;
  valueLabel: string;
  gainLabel: string;
  gainClass: string;
  isArchived: boolean;
  isSelected: boolean;
}

export const toAccountItem = (a: SavingAccount, selectedId: string | null): AccountItem => ({
  account: a,
  id: a.id,
  name: a.name,
  summary: ACCOUNT_TYPE_LABELS[a.account_type],
  valueLabel: formatAmount(a.current_value),
  // Without a value typed in, the gain is always 0: say so instead.
  gainLabel: a.last_valued_at ? [signed(a.gain), pct(a.gain_pct)].filter(Boolean).join(" ") : "No value yet",
  gainClass: a.last_valued_at ? gainClass(a.gain) : "text-muted",
  isArchived: a.archived,
  isSelected: a.id === selectedId,
});

/** The three cards for one account. */
export const toAccountStatItems = (a: SavingAccount): StatItem[] => [
  {
    title: "Put in",
    value: formatAmount(a.contributed),
    hint: "Deposits minus withdrawals",
    variant: "info",
  },
  {
    title: "Worth now",
    value: formatAmount(a.current_value),
    hint: a.last_valued_at ? `Value of ${a.last_valued_at}, plus what moved since` : "No value entered yet",
    variant: "primary",
  },
  {
    title: "Gain / loss",
    value: signed(a.gain),
    hint: pct(a.gain_pct),
    variant: a.gain < 0 ? "danger" : "success",
  },
];

/** Totals over the active accounts, shown above the list. */
export const toTotalStatItems = (accounts: SavingAccount[]): StatItem[] => {
  const active = accounts.filter((a) => !a.archived);
  const contributed = active.reduce((t, a) => t + a.contributed, 0);
  const value = active.reduce((t, a) => t + a.current_value, 0);
  const gain = value - contributed;

  return [
    { title: "Total put in", value: formatAmount(contributed), hint: "Active accounts", variant: "info" },
    { title: "Total worth", value: formatAmount(value), hint: "Active accounts", variant: "primary" },
    {
      title: "Total gain / loss",
      value: signed(gain),
      hint: contributed > 0 ? pct((gain / contributed) * 100) : "",
      variant: gain < 0 ? "danger" : "success",
    },
  ];
};

export interface ValuationView {
  id: string;
  dateLabel: string;
  valueLabel: string;
}

export const toValuationView = (v: AccountValuation): ValuationView => ({
  id: v.id,
  dateLabel: v.valuation_date,
  valueLabel: formatAmount(v.value),
});

export interface AccountTransactionView {
  transaction_id: string;
  dateLabel: string;
  descriptionLabel: string;
  typeLabel: string;
  amountLabel: string;
  amountClass: string;
}

export const toAccountTransactionView = (t: Transaction): AccountTransactionView => {
  const isWithdrawal = t.saving?.is_withdrawal ?? false;
  return {
    transaction_id: t.transaction_id,
    dateLabel: t.transaction_date.slice(0, 10),
    descriptionLabel: t.description || "—",
    typeLabel: isWithdrawal ? "Withdrawal" : "Deposit",
    amountLabel: isWithdrawal ? `− ${formatAmount(t.amount)}` : `+ ${formatAmount(t.amount)}`,
    amountClass: isWithdrawal ? "text-danger" : "text-success",
  };
};
