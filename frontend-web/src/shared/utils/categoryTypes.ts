import { CATEGORY_TYPES, type CategoryType } from "@project/shared-types/categories";

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  INCOME: "Income",
  EXPENSE: "Expense",
  SAVING: "Saving",
};

// Text colour for amounts and headings of each type.
export const CATEGORY_TYPE_TEXT_CLASS: Record<CategoryType, string> = {
  INCOME: "text-success",
  EXPENSE: "text-danger",
  SAVING: "text-info",
};

export const categoryTypeOptions = CATEGORY_TYPES.map((type) => ({
  value: type,
  label: CATEGORY_TYPE_LABELS[type],
}));

export interface CategoryGroup<T> {
  type: CategoryType;
  label: string;
  categories: T[];
}

// One group per type, in CATEGORY_TYPES order (Income, Expense, Saving).
// Keeps the order of `categories` inside each group.
export const groupByType = <T extends { category_type: CategoryType }>(categories: T[]): CategoryGroup<T>[] =>
  CATEGORY_TYPES.map((type) => ({
    type,
    label: CATEGORY_TYPE_LABELS[type],
    categories: categories.filter((c) => c.category_type === type),
  }));
