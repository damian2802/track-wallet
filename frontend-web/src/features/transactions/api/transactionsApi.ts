import type {
  AddUserTransactionsDto,
  GetUserCategories,
  GetUserTransactionsResponse,
  Transaction,
  TransactionCursor,
  UpdateUserTransactionsDto,
} from "@project/shared-types";
import axios from "axios";

const transactionUrl = '/api/transactions';

export const getTransactions = async (cursor?: TransactionCursor | null): Promise<GetUserTransactionsResponse> => {
  const params = cursor
    ? { last_id: cursor.last_id, last_transaction_date: cursor.last_transaction_date }
    : {};

  const res = await axios.get(
    `${transactionUrl}/data`,
    { params, withCredentials: true }
  );
  return res.data;
};

export const getUserCategories = async (): Promise<GetUserCategories[]> => {
  const res = await axios.get(
    `${transactionUrl}/categories`, { withCredentials: true }
  );
  return res.data;
};

export const addUserTransactions = async (
  dto: AddUserTransactionsDto
): Promise<Transaction> => {
  const res = await axios.post(`${transactionUrl}/data`, dto, { withCredentials: true });
  return res.data;
};

export const updateUserTransactions = async (dto: UpdateUserTransactionsDto): Promise<Transaction> => {
  const res = await axios.put(
    `${transactionUrl}/data/${dto.id}`,
    dto, { withCredentials: true  }
  );
  return res.data;
};

export const deleteUserTransactions = async (id: number): Promise<void> => {
  await axios.delete(`${transactionUrl}/data/${id}`, {withCredentials: true});
};
