// What a saving account is worth, worked out from its database row (no database calls).
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import type { SavingAccountRow } from "../repositories/savingAccountRepos.js";
import { round } from "../../../utils/math.js";

/**
 * contributed = deposits - withdrawals. current_value = latest valuation plus
 * whatever went in/out after it, or contributed without a valuation (gain 0).
 */
export const toSavingAccount = (row: SavingAccountRow): SavingAccount => {
  const contributed = round(Number(row.contributed), 2);
  const currentValue =
    row.last_value === null ? contributed : round(Number(row.last_value) + Number(row.contributed_after), 2);
  const gain = round(currentValue - contributed, 2);

  return {
    id: row.id,
    name: row.name,
    account_type: row.account_type,
    archived: row.archived,
    transaction_count: row.transaction_count,
    contributed,
    current_value: currentValue,
    gain,
    gain_pct: contributed > 0 ? round((gain / contributed) * 100, 2) : null,
    last_valued_at: row.last_valued_at,
  };
};
