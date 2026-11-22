import {
  CATEGORY_NAME_MAX_LENGTH,
  type Category,
  type CategoryType,
} from "@project/shared-types/categories";

// UI-only shape for the add/edit form.
export interface CategoryFormValues {
  category_name: string;
  category_type: CategoryType | ""; // "" until a type is picked
}

export const emptyCategoryForm = (): CategoryFormValues => ({
  category_name: "",
  category_type: "",
});

export const valuesFromCategory = (c: Category): CategoryFormValues => ({
  category_name: c.category_name,
  category_type: c.category_type,
});

// Returns an error message, or null when valid. Same rules as the backend.
export const validateCategoryForm = (v: CategoryFormValues): string | null => {
  const name = v.category_name.trim();
  if (name.length === 0) return "Please enter a name";
  if (name.length > CATEGORY_NAME_MAX_LENGTH) {
    return `Name must be at most ${CATEGORY_NAME_MAX_LENGTH} characters`;
  }
  if (v.category_type === "") return "Please choose a type";
  return null;
};
