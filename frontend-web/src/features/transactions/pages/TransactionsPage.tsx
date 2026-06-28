import { useTransactionsManager } from "../hooks/useTransactionsManager";
import TransactionForm from "../components/TransactionForm";
import TransactionTable from "../components/TransactionTable";

export default function TransactionsPage() {
  const {
    transactions,
    isLoading,
    error,
    hasMore,
    categories,
    loadCategories,
    scrollRef,
    sentinelRef,
    addForm,
    editor,
  } = useTransactionsManager();

  return (
    // Full-height column so the table flexes to fill space and the
    // "Add transaction" card is pinned to the bottom of the viewport.
    // `main` has p-4 (3rem top+bottom), hence the calc.
    <div className="d-flex flex-column" style={{ height: "calc(100vh - 3rem)" }}>
      <h4 className="mb-4">Transactions</h4>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Scroll container fills remaining height; the table scrolls internally
          and the sentinel below triggers infinite loading.
          `minHeight: 0` lets the flex child shrink so its overflow can scroll. */}
      <div
        ref={scrollRef}
        className="border rounded flex-grow-1"
        style={{ overflowY: "auto", minHeight: 0 }}
      >
        <TransactionTable
          transactions={transactions}
          categories={categories}
          editor={editor}
        />

        {/* Infinite-scroll sentinel + loading indicator */}
        <div ref={sentinelRef} className="text-center py-3">
          {isLoading && <div className="spinner-border text-primary" />}
          {!isLoading && !hasMore && transactions.length > 0 && (
            <span className="text-muted small">No more transactions</span>
          )}
        </div>
      </div>

      <div className="card mt-2">
        <div className="card-body">
          <h6 className="card-subtitle mb-3 text-muted">Add transaction</h6>
          <TransactionForm
            categories={categories}
            form={addForm}
            onLoadCategories={loadCategories}
          />
        </div>
      </div>
    </div>
  );
}
