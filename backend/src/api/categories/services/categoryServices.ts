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
export const createInitialCategories = async (userId: string) =>
  repo.insertCategories(userId, DEFAULT_CATEGORIES);

// Used by other modules (transactions) to check a category belongs to the user.
export const assertUserCategory = async (userId: string, categoryId: number) => {
  if (!(await repo.userCategoryExists(userId, categoryId))) {
    throw new HttpError(404, "Category not found");
  }
};

// Used by transactions: the category's key (e.g. "FUEL") and type, or 404
// when it isn't the user's category.
export const getUserCategoryMeta = async (
  userId: string,
  categoryId: number
): Promise<{ category_key: CategoryKey | null; category_type: CategoryType }> => {
  const result = await repo.getCategoryKey(userId, categoryId);
  if (!result) throw new HttpError(404, "Category not found");

  return result;
};


export const getCategories = async (userId: string): Promise<Category[]> =>
  repo.getCategories(userId);

export const getCategoryById = async (userId: string, id: number): Promise<Category> => {
  const result = await repo.getCategoryById(userId, id);
  if (!result) throw new HttpError(404, "Category not found");

  return result;
};

const assertNameIsFree = async (userId: string, name: string, excludeId?: number) => {
  if (await repo.categoryNameExists(userId, name, excludeId)) {
    throw new HttpError(409, "A category with this name already exists");
  }
};

export const addCategory = async (userId: string, dto: AddCategoryDto): Promise<Category> => {
  await assertNameIsFree(userId, dto.category_name);
  const saved = await repo.addCategory(userId, dto);

  return getCategoryById(userId, Number(saved.id));
};

export const updateCategory = async (userId: string, dto: UpdateCategoryDto): Promise<Category> => {
  const existing = await getCategoryById(userId, dto.id);

  if (
    existing.default_value &&
    dto.category_type !== undefined &&
    dto.category_type !== existing.category_type
  ) {
    throw new HttpError(403, "The type of a default category can't be changed");
  }
  if (dto.category_name !== undefined) {
    await assertNameIsFree(userId, dto.category_name, dto.id);
  }

  const saved = await repo.updateCategory(userId, dto);
  if (!saved) throw new HttpError(404, "Category not found");

  return getCategoryById(userId, dto.id);
};

export const deleteCategory = async (userId: string, dto: DeleteCategoryDto): Promise<DeleteCategoryResponse> => {
  const existing = await getCategoryById(userId, dto.id);

  if (existing.default_value) {
    throw new HttpError(403, "Default categories can't be deleted");
  }

  const count = existing.transaction_count;
  const recurringCount = existing.recurring_count;
  let reassignTo: number | undefined;
  let deleteTransactions = false;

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
      const target = await repo.getCategoryById(userId, dto.reassign_to);
      if (!target) throw new HttpError(404, "Category to move the transactions to was not found");
      if (target.category_type !== existing.category_type) {
        throw new HttpError(422, "Transactions can only be moved to a category of the same type");
      }
      reassignTo = dto.reassign_to;
    } else {
      deleteTransactions = true;
    }
  }

  const result = await repo.deleteCategory(userId, dto.id, { reassign_to: reassignTo, delete_transactions: deleteTransactions });
  if (!result) throw new HttpError(404, "Category not found");

  return {
    category_id: result.category_id,
    reassigned_to: reassignTo === undefined ? null : String(reassignTo),
    moved_transaction_ids: reassignTo === undefined ? [] : result.transaction_ids,
    deleted_transaction_ids: deleteTransactions ? result.transaction_ids : [],
    moved_recurring_ids: reassignTo === undefined ? [] : result.recurring_ids,
    deleted_recurring_ids: deleteTransactions ? result.recurring_ids : [],
  };
};
