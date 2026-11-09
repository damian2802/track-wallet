import CategoryForm from "../components/CategoryForm";
import CategoryGroupCard from "../components/CategoryGroupCard";
import DeleteCategoryForm from "../components/DeleteCategoryForm";
import { useCategoryDelete } from "../hooks/useCategoryDelete";
import { useCategoryEditor } from "../hooks/useCategoryEditor";
import { useCategoryList } from "../hooks/useCategoryList";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import Modal from "../../../shared/components/Modal";
import Spinner from "../../../shared/components/Spinner";

export default function CategoriesLayout() {
  const list = useCategoryList();
  const editor = useCategoryEditor(list.placeCategory);
  const remover = useCategoryDelete(list.categories, list.removeCategory);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="mb-0">Categories</h4>
        <button className="btn btn-primary" onClick={editor.handleStartAdd}>
          Add category
        </button>
      </div>

      <ErrorAlert message={list.error} />

      {list.isLoading ? (
        <Spinner className="d-flex justify-content-center py-4" />
      ) : (
        <div className="row g-3">
          {list.groups.map((group) => (
            <div key={group.type} className="col-lg-4">
              <CategoryGroupCard
                group={group}
                onEdit={editor.handleStartEdit}
                onDelete={remover.handleStartDelete}
              />
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={editor.isOpen} title={editor.title} onClose={() => editor.setIsOpen(false)}>
        <CategoryForm
          values={editor.form}
          typeOptions={editor.typeOptions}
          isTypeLocked={editor.isTypeLocked}
          typeHint={editor.typeHint}
          typeWarning={editor.typeWarning}
          submitLabel={editor.submitLabel}
          isSaving={editor.isSaving}
          error={editor.error}
          onChange={editor.handleFormChange}
          onSubmit={editor.handleSaveCategory}
          onCancel={() => editor.setIsOpen(false)}
        />
      </Modal>

      <Modal isOpen={remover.isOpen} title={remover.title} onClose={() => remover.setTarget(null)}>
        <DeleteCategoryForm
          message={remover.message}
          hasTransactions={remover.hasTransactions}
          choice={remover.choice}
          moveOptions={remover.moveOptions}
          canMove={remover.canMove}
          noMoveTargetLabel={remover.noMoveTargetLabel}
          reassignTo={remover.reassignTo}
          deleteWarning={remover.deleteWarning}
          confirmLabel={remover.confirmLabel}
          canConfirm={remover.canConfirm}
          isDeleting={remover.isDeleting}
          error={remover.error}
          onChoiceChange={remover.setChoice}
          onReassignChange={remover.setReassignTo}
          onConfirm={remover.handleConfirmDelete}
          onCancel={() => remover.setTarget(null)}
        />
      </Modal>
    </div>
  );
}
