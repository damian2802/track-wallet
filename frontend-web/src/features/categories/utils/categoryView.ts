import type { Category, DeleteCategoryResponse } from "@project/shared-types/categories";
import {
  CATEGORY_TYPE_TEXT_CLASS,
  groupByType,
  type CategoryGroup,
} from "../../../shared/utils/categoryTypes";

// What to do with the transactions of a category being deleted ("" = not chosen yet).
export type DeleteChoice = "" | "move" | "delete";

export const transactionCountLabel =(count: number) =>
  `${count} ${count === 1 ? "transaction" : "transactions"}`;

// A category with its display values ready to render.
export interface CategoryView extends Category {
  countLabel: string;
  canDelete: boolean;
}

export interface CategoryGroupView extends CategoryGroup<CategoryView> {
  headingClass: string;
  emptyLabel: string;
}

export const toCategoryGroups = (categories: Category[]): CategoryGroupView[] =>
  groupByType(
    categories.map((c) => ({
      ...c,
      countLabel: transactionCountLabel(c.transaction_count),
      canDelete: !c.default_value,
    }))
  ).map((group) => ({
    ...group,
    headingClass: CATEGORY_TYPE_TEXT_CLASS[group.type],
    emptyLabel: `No ${group.label.toLowerCase()} categories yet.`,
  }));

// Same order as the backend: by name.
const byName = (a: Category, b: Category) =>
  a.category_name.localeCompare(b.category_name, undefined, { sensitivity: "base" });

// Inserts or replaces a saved category, keeping the list sorted.
export const placeInList = (list: Category[], saved: Category) =>
  [...list.filter((c) => c.id !== saved.id), saved].sort(byName);

// Removes the deleted category; moved transactions now count for the target.
export const applyDeletion = (list: Category[], deleted: DeleteCategoryResponse) =>
  list
    .filter((c) => c.id !== deleted.category_id)
    .map((c) =>
      c.id === deleted.reassigned_to
        ? { ...c, transaction_count: c.transaction_count + deleted.moved_transaction_ids.length }
        : c
    );
