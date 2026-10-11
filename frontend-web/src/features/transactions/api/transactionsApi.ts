import type {
  AddUserTransactionsDto,
  DeleteUserTransactionsResponse,
  GetUserCategories,
  GetUserTransactionsResponse,
  Transaction,
  TransactionCursor,
  UpdateUserTransactionsDto,
} from "@project/shared-types";
import api from "../../../lib/api";

const transactionUrl = '/api/transactions';

export const getTransactions = async (cursor?: TransactionCursor | null): Promise<GetUserTransactionsResponse> => {
  const params = cursor
    ? { last_id: cursor.last_id, last_transaction_date: cursor.last_transaction_date }
    : {};

  const res = await api.get(`${transactionUrl}/data`, { params });
  return res.data;
};

export const getUserCategories = async (): Promise<GetUserCategories[]> => {
  const res = await api.get(`${transactionUrl}/categories`);
  return res.data;
};

export const addUserTransactions = async (
  dto: AddUserTransactionsDto
): Promise<Transaction> => {
  const res = await api.post(`${transactionUrl}/data`, dto);
  return res.data;
};

export const updateUserTransactions = async (dto: UpdateUserTransactionsDto): Promise<Transaction> => {
  const res = await api.put(`${transactionUrl}/data/${dto.id}`, dto);
  return res.data;
};

export const deleteUserTransactions = async (id: number): Promise<DeleteUserTransactionsResponse> => {
  const res = await api.delete(`${transactionUrl}/data/${id}`);
  return res.data;
};
