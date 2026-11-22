import type { Transaction } from "@project/shared-types/transactions";
import { formatAmount } from "../../../shared/utils/format";
import { CATEGORY_TYPE_TEXT_CLASS } from "../../../shared/utils/categoryTypes";

// A transaction with its display values ready to render.
export interface TransactionView extends Transaction {
  dateLabel: string;
  categoryLabel: string;
  descriptionLabel: string;
  amountLabel: string;
  amountClass: string;
  /** "Axia · 25.501 L · full · 330 km" for fuel transactions, "" otherwise. */
  fuelLabel: string;
  /** "Deposit · ASNB" / "Withdrawal · ASNB" for savings linked to an account, "" otherwise. */
  savingLabel: string;
  /** "Axia · 45210 km" for Car Maintenance, "" otherwise. */
  maintenanceLabel: string;
  /** Added automatically by a recurring item. */
  isRecurring: boolean;
}

const savingLabel = (t: Transaction) => {
  if (!t.saving) return "";
  if (t.saving.is_withdrawal) return `Withdrawal · ${t.saving.account_name ?? "—"}`;
  return t.saving.account_name ? `Deposit · ${t.saving.account_name}` : "";
};

const fuelLabel = (t: Transaction) => {
  if (!t.fuel) return "";
  const parts = [t.fuel.vehicle_name, `${Number(t.fuel.liters)} L`];
  if (t.fuel.is_full) parts.push("full");
  if (t.fuel.trip_km !== null) parts.push(`${Number(t.fuel.trip_km)} km`);
  return parts.join(" · ");
};

export const toTransactionView = (t: Transaction): TransactionView => ({
  ...t,
  dateLabel: t.transaction_date.slice(0, 10),
  categoryLabel: t.category_name ?? "—",
  descriptionLabel: t.description || "—",
  // A withdrawal is money coming back out of savings.
  amountLabel: t.saving?.is_withdrawal ? `− ${formatAmount(t.amount)}` : formatAmount(t.amount),
  amountClass: t.category_type ? CATEGORY_TYPE_TEXT_CLASS[t.category_type] : "",
  fuelLabel: fuelLabel(t),
  savingLabel: savingLabel(t),
  maintenanceLabel: t.maintenance
    ? [t.maintenance.vehicle_name, t.maintenance.odometer_km === null ? null : `${Number(t.maintenance.odometer_km)} km`]
        .filter(Boolean)
        .join(" · ")
    : "",
  isRecurring: t.recurring_id !== null,
});

// Sets the km on a fuel transaction (the previous fill gets it when the next
// fill is saved). Other transactions are returned as they are.
export const withTripKm = (t: Transaction, transactionId: string, tripKm: number): Transaction =>
  t.transaction_id === transactionId && t.fuel ? { ...t, fuel: { ...t.fuel, trip_km: tripKm.toFixed(1) } } : t;

// Same order as the backend: transaction_date DESC, id DESC.
const comesBefore = (a: Transaction, b: Transaction) => {
  const dateDiff = Date.parse(a.transaction_date) - Date.parse(b.transaction_date);
  if (dateDiff !== 0) return dateDiff > 0;
  return Number(a.transaction_id) > Number(b.transaction_id);
};

// Puts a saved transaction at its sorted position. If it sorts after the last
// loaded row while more pages exist, it's left out: paging will load it later.
export const placeInList = (list: Transaction[], saved: Transaction, hasMore: boolean) => {
  const rest = list.filter((t) => t.transaction_id !== saved.transaction_id);
  const index = rest.findIndex((t) => comesBefore(saved, t));

  if (index === -1) return hasMore ? rest : [...rest, saved];
  return [...rest.slice(0, index), saved, ...rest.slice(index)];
};
