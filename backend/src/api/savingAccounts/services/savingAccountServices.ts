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
import { round } from "../../../utils/math.js";
import { toSavingAccount } from "../utils/accountValue.js";

export const getSavingAccounts = async (userId: string): Promise<SavingAccount[]> =>
  (await repo.getSavingAccounts(userId)).map(toSavingAccount);

export const getSavingAccountById = async (userId: string, id: number): Promise<SavingAccount> => {
  const result = await repo.getSavingAccountById(userId, id);
  if (!result) throw new HttpError(404, "Account not found");

  return toSavingAccount(result);
};

const assertNameIsFree = async (userId: string, name: string, excludeId?: number) => {
  if (await repo.accountNameExists(userId, name, excludeId)) {
    throw new HttpError(409, "An account with this name already exists");
  }
};

export const addSavingAccount = async (userId: string, dto: AddSavingAccountDto): Promise<SavingAccount> => {
  await assertNameIsFree(userId, dto.name);
  const saved = await repo.addSavingAccount(userId, dto);

  return getSavingAccountById(userId, Number(saved.id));
};

export const updateSavingAccount = async (userId: string, dto: UpdateSavingAccountDto): Promise<SavingAccount> => {
  await getSavingAccountById(userId, dto.id);
  if (dto.name !== undefined) {
    await assertNameIsFree(userId, dto.name, dto.id);
  }

  const saved = await repo.updateSavingAccount(userId, dto);
  if (!saved) throw new HttpError(404, "Account not found");

  return getSavingAccountById(userId, dto.id);
};

export const deleteSavingAccount = async (userId: string, id: number): Promise<DeleteSavingAccountResponse> => {
  const existing = await getSavingAccountById(userId, id);

  const count = existing.transaction_count;
  if (count > 0) {
    const noun = count === 1 ? "transaction" : "transactions";
    throw new HttpError(409, `This account has ${count} ${noun}. Archive it instead`);
  }

  const result = await repo.deleteSavingAccount(userId, id);
  if (!result) throw new HttpError(404, "Account not found");

  return result;
};

// ---- valuations ----

export const getValuations = async (
  userId: string,
  accountId: number,
  dto: GetAccountValuationsDto
): Promise<GetAccountValuationsResponse> => {
  await getSavingAccountById(userId, accountId);

  return repo.getValuations(userId, accountId, dto);
};

export const addValuation = async (
  userId: string,
  dto: AddAccountValuationDto
): Promise<AddAccountValuationResponse> => {
  await getSavingAccountById(userId, dto.account_id);

  const valuation = await repo.addValuation(userId, dto);
  if (!valuation) throw new HttpError(404, "Account not found");

  return { valuation, account: await getSavingAccountById(userId, dto.account_id) };
};

export const deleteValuation = async (
  userId: string,
  accountId: number,
  valuationId: number
): Promise<DeleteAccountValuationResponse> => {
  await getSavingAccountById(userId, accountId);

  const result = await repo.deleteValuation(userId, accountId, valuationId);
  if (!result) throw new HttpError(404, "Value not found");

  return { valuation_id: result.valuation_id, account: await getSavingAccountById(userId, accountId) };
};

// ---- used by other modules ----

// Dashboard: current value of all active accounts together.
export const getTotalAccountValue = async (userId: string): Promise<number> => {
  const accounts = (await repo.getActiveAccounts(userId)).map(toSavingAccount);

  return round(accounts.reduce((total, a) => total + a.current_value, 0), 2);
};
