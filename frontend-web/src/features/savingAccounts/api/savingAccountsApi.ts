import type {
  GetTransactionsResponse,
  TransactionCursor,
} from "@project/shared-types/transactions";
import type {
  AddAccountValuationResponse,
  AddSavingAccountDto,
  DeleteAccountValuationResponse,
  DeleteSavingAccountResponse,
  GetAccountValuationsResponse,
  SavingAccount,
  UpdateSavingAccountDto,
  ValuationCursor,
} from "@project/shared-types/savingAccounts";
import api from "../../../lib/api";

const accountsUrl = "/api/saving-accounts";

export const getSavingAccounts = async (): Promise<SavingAccount[]> => {
  const res = await api.get(accountsUrl);
  return res.data;
};

export const addSavingAccount = async (dto: AddSavingAccountDto): Promise<SavingAccount> => {
  const res = await api.post(accountsUrl, dto);
  return res.data;
};

export const updateSavingAccount = async (dto: UpdateSavingAccountDto): Promise<SavingAccount> => {
  const res = await api.put(`${accountsUrl}/${dto.id}`, dto);
  return res.data;
};

export const deleteSavingAccount = async (id: string): Promise<DeleteSavingAccountResponse> => {
  const res = await api.delete(`${accountsUrl}/${id}`);
  return res.data;
};

export const getValuations = async (id: string, cursor: ValuationCursor | null): Promise<GetAccountValuationsResponse> => {
  const res = await api.get(`${accountsUrl}/${id}/valuations`, { params: cursor ?? {} });
  return res.data;
};

export const addValuation = async (
  id: string,
  valuationDate: string,
  value: number
): Promise<AddAccountValuationResponse> => {
  const res = await api.post(`${accountsUrl}/${id}/valuations`, { valuation_date: valuationDate, value });
  return res.data;
};

export const deleteValuation = async (id: string, valuationId: string): Promise<DeleteAccountValuationResponse> => {
  const res = await api.delete(`${accountsUrl}/${id}/valuations/${valuationId}`);
  return res.data;
};

// The account's deposits and withdrawals, from the transactions module.
export const getAccountTransactions = async (
  id: string,
  cursor: TransactionCursor | null
): Promise<GetTransactionsResponse> => {
  const res = await api.get("/api/transactions/data", { params: { saving_account_id: id, ...(cursor ?? {}) } });
  return res.data;
};
