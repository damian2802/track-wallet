import type {
  AddCategoryDto,
  Category,
  DeleteCategoryResponse,
  UpdateCategoryDto,
} from "@project/shared-types/categories";
import api from "../../../lib/api";

const categoryUrl = "/api/categories";

export const getCategories = async (): Promise<Category[]> => {
  const res = await api.get(categoryUrl);
  return res.data;
};

export const addCategory = async (dto: AddCategoryDto): Promise<Category> => {
  const res = await api.post(categoryUrl, dto);
  return res.data;
};

export const updateCategory = async ({ id, ...body }: UpdateCategoryDto): Promise<Category> => {
  const res = await api.put(`${categoryUrl}/${id}`, body);
  return res.data;
};

// A category with transactions needs reassign_to or delete_transactions.
export const deleteCategory = async (
  id: string,
  options: { reassign_to?: string; delete_transactions?: boolean } = {}
): Promise<DeleteCategoryResponse> => {
  const res = await api.delete(`${categoryUrl}/${id}`, {
    params: {
      reassign_to: options.reassign_to,
      delete_transactions: options.delete_transactions ? "true" : undefined,
    },
  });
  return res.data;
};
