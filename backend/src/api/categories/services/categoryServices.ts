// backend\src\api\categories\services\categoryServices.ts
import * as repo from "../repositories/categoryRepos.js";
import { HttpError } from "../../../utils/httpError.js";
import {
  AddCategoryDto,
  Category,
  CategoryKey,
  CategoryType,
  DeleteCategoryDto,
  DeleteCategoryResponse,
  UpdateCategoryDto,
} from "@project/shared-types/categories";

const DEFAULT_CATEGORIES: { name: string; type: CategoryType; key: CategoryKey | null }[] = [
  { name: "Salary", type: "INCOME", key: null },
  { name: "Subscription", type: "EXPENSE", key: null },
  { name: "Debt", type: "EXPENSE", key: null },
  { name: "Saving", type: "SAVING", key: null },
  { name: "Investment", type: "SAVING", key: null },
  { name: "Food & Drinks", type: "EXPENSE", key: null },
  { name: "Travel & Transport", type: "EXPENSE", key: null },
  { name: "Fuel", type: "EXPENSE", key: "FUEL" },
  { name: "Car Maintenance", type: "EXPENSE", key: "MAINTENANCE" },
  { name: "Personal Care", type: "EXPENSE", key: null },
];

// Called from the better-auth user.create hook.
export const createInitialCategories = async (user_id: string) =>
  repo.insertCategories(user_id, DEFAULT_CATEGORIES);

// Used by other modules (transactions) to check a category belongs to the user.
export const assertUserCategory = async (user_id: string, category_id: number) => {
  if (!(await repo.userCategoryExists(user_id, category_id))) {
    throw new HttpError(404, "Category not found");
  }
};

// Used by transactions: the category's key (e.g. "FUEL") and type, or 404
// when it isn't the user's category.
export const getUserCategoryMeta = async (
  user_id: string,
  category_id: number
): Promise<{ category_key: CategoryKey | null; category_type: CategoryType }> => {
  const result = await repo.getCategoryKey(user_id, category_id);
  if (!result) throw new HttpError(404, "Category not found");

  return result;
};


export const getCategories = async (user_id: string): Promise<Category[]> =>
  repo.getCategories(user_id);

export const getCategoryById = async (user_id: string, id: number): Promise<Category> => {
  const result = await repo.getCategoryById(user_id, id);
  if (!result) throw new HttpError(404, "Category not found");

  return result;
};

const assertNameIsFree = async (user_id: string, name: string, exclude_id?: number) => {
  if (await repo.categoryNameExists(user_id, name, exclude_id)) {
    throw new HttpError(409, "A category with this name already exists");
  }
};

export const addCategory = async (user_id: string, dto: AddCategoryDto): Promise<Category> => {
  await assertNameIsFree(user_id, dto.category_name);
  const saved = await repo.addCategory(user_id, dto);

  return getCategoryById(user_id, Number(saved.id));
};

export const updateCategory = async (user_id: string, dto: UpdateCategoryDto): Promise<Category> => {
  const existing = await getCategoryById(user_id, dto.id);

  if (
    existing.default_value &&
    dto.category_type !== undefined &&
    dto.category_type !== existing.category_type
  ) {
    throw new HttpError(403, "The type of a default category can't be changed");
  }
  if (dto.category_name !== undefined) {
    await assertNameIsFree(user_id, dto.category_name, dto.id);
  }

  const saved = await repo.updateCategory(user_id, dto);
  if (!saved) throw new HttpError(404, "Category not found");

  return getCategoryById(user_id, dto.id);
};

export const deleteCategory = async (user_id: string, dto: DeleteCategoryDto): Promise<DeleteCategoryResponse> => {
  const existing = await getCategoryById(user_id, dto.id);

  if (existing.default_value) {
    throw new HttpError(403, "Default categories can't be deleted");
  }

  const count = existing.transaction_count;
  const recurringCount = existing.recurring_count;
  let reassign_to: number | undefined;
  let delete_transactions = false;

  if (count > 0 || recurringCount > 0) {
    if (dto.reassign_to === undefined && !dto.delete_transactions) {
      const parts: string[] = [];
      if (count > 0) parts.push(`${count} ${count === 1 ? "transaction" : "transactions"}`);
      if (recurringCount > 0) {
        parts.push(`${recurringCount} ${recurringCount === 1 ? "recurring item" : "recurring items"}`);
      }
      throw new HttpError(
        409,
        `This category has ${parts.join(" and ")}. Move them to another category or delete them too`
      );
    }

    if (dto.reassign_to !== undefined) {
      const target = await repo.getCategoryById(user_id, dto.reassign_to);
      if (!target) throw new HttpError(404, "Category to move the transactions to was not found");
      if (target.category_type !== existing.category_type) {
        throw new HttpError(422, "Transactions can only be moved to a category of the same type");
      }
      reassign_to = dto.reassign_to;
    } else {
      delete_transactions = true;
    }
  }

  const result = await repo.deleteCategory(user_id, dto.id, { reassign_to, delete_transactions });
  if (!result) throw new HttpError(404, "Category not found");

  return {
    category_id: result.category_id,
    reassigned_to: reassign_to === undefined ? null : String(reassign_to),
    moved_transaction_ids: reassign_to === undefined ? [] : result.transaction_ids,
    deleted_transaction_ids: delete_transactions ? result.transaction_ids : [],
    moved_recurring_ids: reassign_to === undefined ? [] : result.recurring_ids,
    deleted_recurring_ids: delete_transactions ? result.recurring_ids : [],
  };
};
