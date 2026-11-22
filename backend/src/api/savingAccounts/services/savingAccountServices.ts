import * as repo from "../repositories/savingAccountRepos.js";
import { HttpError } from "../../../utils/httpError.js";
import {
  AddAccountValuationDto,
  AddAccountValuationResponse,
  AddSavingAccountDto,
  DeleteAccountValuationResponse,
  DeleteSavingAccountResponse,
  GetAccountValuationsDto,
  GetAccountValuationsResponse,
  SavingAccount,
  UpdateSavingAccountDto,
} from "@project/shared-types/savingAccounts";

const round = (n: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
};

/**
 * contributed = deposits - withdrawals. current_value = latest valuation plus
 * whatever went in/out after it, or contributed without a valuation (gain 0).
 */
export const toSavingAccount = (row: repo.SavingAccountRow): SavingAccount => {
  const contributed = round(Number(row.contributed), 2);
  const current_value =
    row.last_value === null ? contributed : round(Number(row.last_value) + Number(row.contributed_after), 2);
  const gain = round(current_value - contributed, 2);

  return {
    id: row.id,
    name: row.name,
    account_type: row.account_type,
    archived: row.archived,
    transaction_count: row.transaction_count,
    contributed,
    current_value,
    gain,
    gain_pct: contributed > 0 ? round((gain / contributed) * 100, 2) : null,
    last_valued_at: row.last_valued_at,
  };
};

export const getSavingAccounts = async (user_id: string): Promise<SavingAccount[]> =>
  (await repo.getSavingAccounts(user_id)).map(toSavingAccount);

export const getSavingAccountById = async (user_id: string, id: number): Promise<SavingAccount> => {
  const result = await repo.getSavingAccountById(user_id, id);
  if (!result) throw new HttpError(404, "Account not found");

  return toSavingAccount(result);
};

const assertNameIsFree = async (user_id: string, name: string, exclude_id?: number) => {
  if (await repo.accountNameExists(user_id, name, exclude_id)) {
    throw new HttpError(409, "An account with this name already exists");
  }
};

export const addSavingAccount = async (user_id: string, dto: AddSavingAccountDto): Promise<SavingAccount> => {
  await assertNameIsFree(user_id, dto.name);
  const saved = await repo.addSavingAccount(user_id, dto);

  return getSavingAccountById(user_id, Number(saved.id));
};

export const updateSavingAccount = async (user_id: string, dto: UpdateSavingAccountDto): Promise<SavingAccount> => {
  await getSavingAccountById(user_id, dto.id);
  if (dto.name !== undefined) {
    await assertNameIsFree(user_id, dto.name, dto.id);
  }

  const saved = await repo.updateSavingAccount(user_id, dto);
  if (!saved) throw new HttpError(404, "Account not found");

  return getSavingAccountById(user_id, dto.id);
};

export const deleteSavingAccount = async (user_id: string, id: number): Promise<DeleteSavingAccountResponse> => {
  const existing = await getSavingAccountById(user_id, id);

  const count = existing.transaction_count;
  if (count > 0) {
    const noun = count === 1 ? "transaction" : "transactions";
    throw new HttpError(409, `This account has ${count} ${noun}. Archive it instead`);
  }

  const result = await repo.deleteSavingAccount(user_id, id);
  if (!result) throw new HttpError(404, "Account not found");

  return result;
};

// ---- valuations ----

export const getValuations = async (
  user_id: string,
  account_id: number,
  dto: GetAccountValuationsDto
): Promise<GetAccountValuationsResponse> => {
  await getSavingAccountById(user_id, account_id);

  return repo.getValuations(user_id, account_id, dto);
};

export const addValuation = async (
  user_id: string,
  dto: AddAccountValuationDto
): Promise<AddAccountValuationResponse> => {
  await getSavingAccountById(user_id, dto.account_id);

  const valuation = await repo.addValuation(user_id, dto);
  if (!valuation) throw new HttpError(404, "Account not found");

  return { valuation, account: await getSavingAccountById(user_id, dto.account_id) };
};

export const deleteValuation = async (
  user_id: string,
  account_id: number,
  valuation_id: number
): Promise<DeleteAccountValuationResponse> => {
  await getSavingAccountById(user_id, account_id);

  const result = await repo.deleteValuation(user_id, account_id, valuation_id);
  if (!result) throw new HttpError(404, "Value not found");

  return { valuation_id: result.valuation_id, account: await getSavingAccountById(user_id, account_id) };
};

// ---- used by other modules ----

// Dashboard: current value of all active accounts together.
export const getTotalAccountValue = async (user_id: string): Promise<number> => {
  const accounts = (await repo.getActiveAccounts(user_id)).map(toSavingAccount);

  return round(accounts.reduce((total, a) => total + a.current_value, 0), 2);
};
