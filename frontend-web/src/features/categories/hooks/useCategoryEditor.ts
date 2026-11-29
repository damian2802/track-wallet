import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Category, CategoryType } from "@project/shared-types/categories";
import { addCategory, updateCategory } from "../api/categoriesApi";
import { emptyCategoryForm, validateCategoryForm, valuesFromCategory } from "../utils/categoryForm";
import { transactionCountLabel } from "../utils/categoryView";
import { CATEGORY_TYPE_LABELS, categoryTypeOptions } from "../../../shared/utils/categoryTypes";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Add/edit dialog. `editing` is null when adding a new category.
export function useCategoryEditor(placeCategory: (saved: Category) => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(emptyCategoryForm);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleStartAdd = () => {
    setEditing(null);
    setForm(emptyCategoryForm());
    setError("");
    setIsOpen(true);
  };

  const handleStartEdit = (category: Category) => {
    setEditing(category);
    setForm(valuesFromCategory(category));
    setError("");
    setIsOpen(true);
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Default categories can be renamed, but their type can't change.
  const isTypeLocked = editing?.default_value ?? false;

  const handleSaveCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateCategoryForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    const categoryName = form.category_name.trim();
    const categoryType = form.category_type as CategoryType;

    setIsSaving(true);
    setError("");
    try {
      const saved = editing
        ? await updateCategory({
            id: Number(editing.id),
            category_name: categoryName,
            category_type: isTypeLocked ? undefined : categoryType,
          })
        : await addCategory({ category_name: categoryName, category_type: categoryType });
      placeCategory(saved);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save category"));
    } finally {
      setIsSaving(false);
    }
  };

  // Changing the type of a category that has transactions moves them in the totals.
  const typeWarning =
    editing &&
    !isTypeLocked &&
    form.category_type !== "" &&
    form.category_type !== editing.category_type &&
    editing.transaction_count > 0
      ? `Its ${transactionCountLabel(editing.transaction_count)} will count as ${CATEGORY_TYPE_LABELS[form.category_type].toLowerCase()} instead.`
      : "";

  return {
    isOpen,
    setIsOpen,
    form,
    isSaving,
    error,
    title: editing ? "Edit category" : "Add category",
    submitLabel: editing ? "Save" : "Add",
    typeOptions: categoryTypeOptions,
    isTypeLocked,
    typeHint: isTypeLocked ? "The type of a default category can't be changed." : "",
    typeWarning,
    handleStartAdd,
    handleStartEdit,
    handleFormChange,
    handleSaveCategory,
  };
}
