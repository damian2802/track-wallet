import { useState } from "react";
import type { Category, DeleteCategoryResponse } from "@project/shared-types/categories";
import { deleteCategory } from "../api/categoriesApi";
import { usageLabel, type DeleteChoice } from "../utils/categoryView";
import { CATEGORY_TYPE_LABELS } from "../../../shared/utils/categoryTypes";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Delete dialog. `target` is the category being deleted (null = closed).
export function useCategoryDelete(
  categories: Category[],
  removeCategory: (deleted: DeleteCategoryResponse) => void
) {
  const [target, setTarget] = useState<Category | null>(null);
  const [choice, setChoice] = useState<DeleteChoice>("");
  const [reassignTo, setReassignTo] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  // Recurring items move or get deleted together with the transactions.
  const count = target?.transaction_count ?? 0;
  const recurringCount = target?.recurring_count ?? 0;
  const hasTransactions = count > 0 || recurringCount > 0;

  // Transactions can only move to another category of the same type.
  const moveOptions = target
    ? categories.filter((c) => c.id !== target.id && c.category_type === target.category_type)
    : [];

  const handleStartDelete = (category: Category) => {
    setTarget(category);
    setChoice("");
    setReassignTo("");
    setError("");
  };

  const canConfirm =
    !isDeleting &&
    (!hasTransactions || choice === "delete" || (choice === "move" && reassignTo !== ""));

  const handleConfirmDelete = async () => {
    if (!target || !canConfirm) return;

    setIsDeleting(true);
    setError("");
    try {
      const deleted = await deleteCategory(
        target.id,
        !hasTransactions
          ? {}
          : choice === "move"
            ? { reassign_to: reassignTo }
            : { delete_transactions: true }
      );
      removeCategory(deleted);
      setTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete category"));
    } finally {
      setIsDeleting(false);
    }
  };

  const countLabel = usageLabel(count, recurringCount);
  const typeLabel = target ? CATEGORY_TYPE_LABELS[target.category_type].toLowerCase() : "";

  return {
    target,
    setTarget,
    choice,
    setChoice,
    reassignTo,
    setReassignTo,
    isDeleting,
    error,
    isOpen: target !== null,
    title: target ? `Delete "${target.category_name}"?` : "",
    message: hasTransactions
      ? `This category has ${countLabel}. What should happen to them?`
      : "This category has no transactions.",
    hasTransactions,
    moveOptions,
    canMove: moveOptions.length > 0,
    noMoveTargetLabel: `There's no other ${typeLabel} category to move them to.`,
    deleteWarning: `This permanently deletes ${countLabel}.`,
    canConfirm,
    confirmLabel: !hasTransactions
      ? "Delete category"
      : choice === "delete"
        ? `Delete category and ${countLabel}`
        : count > 0
          ? "Move transactions and delete"
          : "Move and delete",
    handleStartDelete,
    handleConfirmDelete,
  };
}
