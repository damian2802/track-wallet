// backend\src\api\categories\schemas\categorySchemas.ts
import { z } from "zod";
import { CATEGORY_NAME_MAX_LENGTH, CATEGORY_TYPES } from "@project/shared-types/categories";
import { hasAnyField, id, queryBoolean, trimmedName } from "../../../utils/validation.js";

const NAME_LENGTH_MESSAGE = `Category name must be 1 to ${CATEGORY_NAME_MAX_LENGTH} characters`;

const categoryName = trimmedName("Invalid category name", NAME_LENGTH_MESSAGE, CATEGORY_NAME_MAX_LENGTH);
const categoryType = z.enum(CATEGORY_TYPES, "Invalid category type");

export const categoryIdSchema = id("Invalid category id");

export const addCategorySchema = z.object({
  category_name: categoryName,
  category_type: categoryType,
});

export const updateCategorySchema = z
  .object({
    category_name: categoryName.optional(),
    category_type: categoryType.optional(),
  })
  .refine(hasAnyField, "Nothing to update");

// The route id plus the query string of DELETE /:id.
export const deleteCategorySchema = z
  .object({
    id: categoryIdSchema,
    reassign_to: id("Invalid reassign_to").optional(),
    delete_transactions: queryBoolean("delete_transactions must be true or false").default(false),
  })
  .refine(
    (q) => q.reassign_to === undefined || !q.delete_transactions,
    "Send either reassign_to or delete_transactions, not both",
  )
  .refine((q) => q.reassign_to !== q.id, "Transactions can't be moved to the category being deleted");
