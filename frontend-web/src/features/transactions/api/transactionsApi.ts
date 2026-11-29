import type {
  AddTransactionDto,
  DeleteTransactionResponse,
  GetTransactionsResponse,
  Transaction,
  TransactionCursor,
  TransactionFilters,
  UpdateTransactionDto,
} from "@project/shared-types/transactions";
import type { Category } from "@project/shared-types/categories";
import type { Vehicle } from "@project/shared-types/vehicles";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import api from "../../../lib/api";

const transactionUrl = '/api/transactions';

// One page of the (filtered) list.
export const getTransactions = async (
  cursor?: TransactionCursor | null,
  filters: TransactionFilters = {}
): Promise<GetTransactionsResponse> => {
  const params = {
    ...filters,
    // Sent as "3,7": the backend reads a comma-separated list.
    category_ids: filters.category_ids?.join(","),
    ...(cursor ? { last_id: cursor.last_id, last_transaction_date: cursor.last_transaction_date } : {}),
  };

  const res = await api.get(`${transactionUrl}/data`, { params });
  return res.data;
};

// Categories for the pickers, from the categories module.
export const getUserCategories = async (): Promise<Category[]> => {
  const res = await api.get("/api/categories");
  return res.data;
};

// Accounts for the saving fields, from the saving accounts module.
export const getSavingAccounts = async (): Promise<SavingAccount[]> => {
  const res = await api.get("/api/saving-accounts");
  return res.data;
};

// Cars for the fuel fields, from the vehicles module.
export const getVehicles = async (): Promise<Vehicle[]> => {
  const res = await api.get("/api/vehicles");
  return res.data;
};

export const addTransaction = async (
  dto: AddTransactionDto
): Promise<Transaction> => {
  const res = await api.post(`${transactionUrl}/data`, dto);
  return res.data;
};

export const updateTransaction = async (dto: UpdateTransactionDto): Promise<Transaction> => {
  const res = await api.put(`${transactionUrl}/data/${dto.id}`, dto);
  return res.data;
};

export const deleteTransaction = async (id: string): Promise<DeleteTransactionResponse> => {
  const res = await api.delete(`${transactionUrl}/data/${id}`);
  return res.data;
};
