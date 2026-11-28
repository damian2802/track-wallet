import type {
  AddRecurringDto,
  DeleteRecurringResponse,
  PreviewRecurringDto,
  PreviewRecurringResponse,
  RecurringTransaction,
  UpdateRecurringDto,
} from "@project/shared-types/recurring";
import type { Category } from "@project/shared-types/categories";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import api from "../../../lib/api";

const recurringUrl = "/api/recurring";

export const getRecurring = async (): Promise<RecurringTransaction[]> => {
  const res = await api.get(recurringUrl);
  return res.data;
};

// The dates a schedule would be added on, worked out by the backend (nulls are left out of the query).
export const previewRecurring = async (
  dto: PreviewRecurringDto,
  signal?: AbortSignal
): Promise<PreviewRecurringResponse> => {
  const res = await api.get(`${recurringUrl}/preview`, { params: dto, signal });
  return res.data;
};

export const addRecurring = async (dto: AddRecurringDto): Promise<RecurringTransaction> => {
  const res = await api.post(recurringUrl, dto);
  return res.data;
};

export const updateRecurring = async ({ id, ...body }: UpdateRecurringDto): Promise<RecurringTransaction> => {
  const res = await api.put(`${recurringUrl}/${id}`, body);
  return res.data;
};

export const deleteRecurring = async (id: string): Promise<DeleteRecurringResponse> => {
  const res = await api.delete(`${recurringUrl}/${id}`);
  return res.data;
};

// Categories for the picker, from the categories module.
export const getCategories = async (): Promise<Category[]> => {
  const res = await api.get("/api/categories");
  return res.data;
};

// Accounts for a Saving item, from the saving accounts module.
export const getSavingAccounts = async (): Promise<SavingAccount[]> => {
  const res = await api.get("/api/saving-accounts");
  return res.data;
};
