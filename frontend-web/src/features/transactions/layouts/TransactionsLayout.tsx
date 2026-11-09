import TransactionForm from "../components/TransactionForm";
import TransactionTable from "../components/TransactionTable";
import { useAddTransaction } from "../hooks/useAddTransaction";
import { useCategories } from "../hooks/useCategories";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
import { useTransactionEditor } from "../hooks/useTransactionEditor";
import { useTransactions } from "../hooks/useTransactions";
import Spinner from "../../../shared/components/Spinner";
import "../styles/TransactionsLayout.css";

export default function TransactionsLayout() {
  const list = useTransactions();
  const categories = useCategories();
  const addTx = useAddTransaction(list.placeTransaction);
  const editor = useTransactionEditor(list.placeTransaction, list.removeTransaction, categories.loadCategories);
  const scroll = useInfiniteScroll(list.loadMore, list.canLoadMore);

  return (
    // Full-height column so the table flexes to fill space and the
    // "Add transaction" card is pinned to the bottom of the viewport.
    <div className="transactions-layout d-flex flex-column">
      <h4 className="mb-4">Transactions</h4>

      {list.error && <div className="alert alert-danger">{list.error}</div>}
      {categories.error && <div className="alert alert-danger">{categories.error}</div>}
      {editor.error && <div className="alert alert-danger">{editor.error}</div>}

      {/* Scroll container fills remaining height; the table scrolls internally
          and the sentinel below triggers infinite loading. */}
      <div ref={scroll.scrollRef} className="transactions-layout__scroll border rounded flex-grow-1 overflow-y-auto">
        <TransactionTable
          rows={list.rows}
          editingId={editor.editingId}
          rowProps={{
            categories: categories.categories,
            values: editor.editForm,
            isSaving: editor.isSaving,
            isDeleting: editor.isDeleting,
            onChange: editor.handleEditFormChange,
            onSave: editor.handleSaveEdit,
            onCancel: () => editor.setEditingId(null),
          }}
          onStartEdit={editor.handleStartEdit}
          onDelete={editor.handleDeleteTransaction}
        />

        {/* Infinite-scroll sentinel + loading indicator */}
        <div ref={scroll.sentinelRef} className="text-center py-3">
          {list.isLoading && <Spinner />}
          {list.showEndOfList && <span className="text-muted small">No more transactions</span>}
        </div>
      </div>

      <div className="card mt-2">
        <div className="card-body">
          <h6 className="card-subtitle mb-3 text-muted">Add transaction</h6>
          <TransactionForm
            categories={categories.categories}
            values={addTx.addForm}
            isSaving={addTx.isSaving}
            error={addTx.error}
            onChange={addTx.handleAddFormChange}
            onSubmit={addTx.handleAddTransaction}
            onCategoryFocus={categories.loadCategories}
          />
        </div>
      </div>
    </div>
  );
}
