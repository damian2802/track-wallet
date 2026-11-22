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

/** "3 transactions", "1 recurring item", "3 transactions and 1 recurring item"; "" when both are 0. */
export const usageLabel = (transactions: number, recurring: number) =>
  [
    transactions > 0 ? transactionCountLabel(transactions) : null,
    recurring > 0 ? `${recurring} ${recurring === 1 ? "recurring item" : "recurring items"}` : null,
  ]
    .filter(Boolean)
    .join(" and ");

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
      countLabel:
        c.recurring_count > 0
          ? usageLabel(c.transaction_count, c.recurring_count)
          : transactionCountLabel(c.transaction_count),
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

// Removes the deleted category; moved transactions and recurring items now count for the target.
export const applyDeletion = (list: Category[], deleted: DeleteCategoryResponse) =>
  list
    .filter((c) => c.id !== deleted.category_id)
    .map((c) =>
      c.id === deleted.reassigned_to
        ? {
            ...c,
            transaction_count: c.transaction_count + deleted.moved_transaction_ids.length,
            recurring_count: c.recurring_count + deleted.moved_recurring_ids.length,
          }
        : c
    );
