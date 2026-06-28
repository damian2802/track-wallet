import { apiClient } from "../../../lib/apiClient";
import type {
  AddUserTransactionsDto,
  GetUserCategories,
  GetUserTransactionsResponse,
  Transaction,
  TransactionCursor,
  UpdateUserTransactionsDto,
} from "@project/shared-types";

// `user_id` is taken from the authenticated session on the backend, so the
// client never sends it.
export type NewTransaction = Omit<AddUserTransactionsDto, "user_id">;
export type EditTransaction = Omit<UpdateUserTransactionsDto, "user_id" | "id">;

export const getTransactions = async (
  cursor?: TransactionCursor | null
): Promise<GetUserTransactionsResponse> => {
  const params = cursor
    ? { last_id: cursor.last_id, last_transaction_date: cursor.last_transaction_date }
    : {};
  const { data } = await apiClient.get<GetUserTransactionsResponse>(
    "/transactions/data",
    { params }
  );
  return data;
};

export const getCategories = async (): Promise<GetUserCategories[]> => {
  const { data } = await apiClient.get<GetUserCategories[]>(
    "/transactions/categories"
  );
  return data;
};

export const createTransaction = async (
  payload: NewTransaction
): Promise<Transaction> => {
  const { data } = await apiClient.post<Transaction>(
    "/transactions/data",
    payload
  );
  return data;
};

export const updateTransaction = async (
  id: number,
  payload: EditTransaction
): Promise<Transaction> => {
  const { data } = await apiClient.put<Transaction>(
    `/transactions/data/${id}`,
    payload
  );
  return data;
};

export const deleteTransaction = async (id: number): Promise<void> => {
  await apiClient.delete(`/transactions/data/${id}`);
};
