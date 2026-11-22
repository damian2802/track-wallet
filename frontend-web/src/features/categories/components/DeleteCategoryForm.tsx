import type { Category } from "@project/shared-types/categories";
import type { DeleteChoice } from "../utils/categoryView";
import ErrorAlert from "../../../shared/components/ErrorAlert";

interface DeleteCategoryFormProps {
  message: string;
  hasTransactions: boolean;
  choice: DeleteChoice;
  moveOptions: Category[];
  canMove: boolean;
  noMoveTargetLabel: string;
  reassignTo: string;
  deleteWarning: string;
  confirmLabel: string;
  canConfirm: boolean;
  isDeleting: boolean;
  error: string;
  onChoiceChange: (choice: DeleteChoice) => void;
  onReassignChange: (categoryId: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteCategoryForm({
  message,
  hasTransactions,
  choice,
  moveOptions,
  canMove,
  noMoveTargetLabel,
  reassignTo,
  deleteWarning,
  confirmLabel,
  canConfirm,
  isDeleting,
  error,
  onChoiceChange,
  onReassignChange,
  onConfirm,
  onCancel,
}: DeleteCategoryFormProps) {
  return (
    <>
      <ErrorAlert message={error} />
      <p>{message}</p>

      {hasTransactions && (
        <div className="mb-3">
          <div className="form-check mb-2">
            <input
              id="delete-choice-move"
              className="form-check-input"
              type="radio"
              name="delete-choice"
              checked={choice === "move"}
              disabled={!canMove}
              onChange={() => onChoiceChange("move")}
            />
            <label htmlFor="delete-choice-move" className="form-check-label">
              Move them to another category
            </label>
            {canMove ? (
              <select
                className="form-select form-select-sm mt-2"
                aria-label="Category to move the transactions to"
                value={reassignTo}
                disabled={choice !== "move"}
                onChange={(e) => onReassignChange(e.target.value)}
              >
                <option value="">Choose a category...</option>
                {moveOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.category_name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="form-text">{noMoveTargetLabel}</div>
            )}
          </div>

          <div className="form-check">
            <input
              id="delete-choice-delete"
              className="form-check-input"
              type="radio"
              name="delete-choice"
              checked={choice === "delete"}
              onChange={() => onChoiceChange("delete")}
            />
            <label htmlFor="delete-choice-delete" className="form-check-label">
              Delete them too
            </label>
            {choice === "delete" && <div className="form-text text-danger">{deleteWarning}</div>}
          </div>
        </div>
      )}

      <div className="d-flex justify-content-end gap-2">
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={isDeleting}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={!canConfirm}>
          {isDeleting ? "Deleting..." : confirmLabel}
        </button>
      </div>
    </>
  );
}
