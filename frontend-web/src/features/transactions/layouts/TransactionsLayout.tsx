import TransactionForm from "../components/TransactionForm";
import TransactionTable from "../components/TransactionTable";
import TransactionFilterBar from "../components/TransactionFilterBar";
import FilterChips from "../components/FilterChips";
import { useTransactionFilters } from "../hooks/useTransactionFilters";
import { useAddTransaction } from "../hooks/useAddTransaction";
import { useCategories } from "../hooks/useCategories";
import { useInfiniteScroll } from "../../../shared/hooks/useInfiniteScroll";
import { useTransactionEditor } from "../hooks/useTransactionEditor";
import { useTransactions } from "../hooks/useTransactions";
import { useVehicles } from "../hooks/useVehicles";
import { useSavingAccounts } from "../hooks/useSavingAccounts";
import Spinner from "../../../shared/components/Spinner";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import "../styles/TransactionsLayout.css";

export default function TransactionsLayout() {
  const categories = useCategories();
  const cars = useVehicles();
  const accounts = useSavingAccounts();
  const filterBar = useTransactionFilters(categories.categories, accounts.accounts, cars.vehicles);
  const list = useTransactions(filterBar.queryFilters);
  const addTx = useAddTransaction(
    list.placeTransaction,
    list.setFuelTripKm,
    cars.loadVehicles,
    categories.fuelCategoryId,
    cars.vehicles,
    categories.savingCategoryIds,
    accounts.accounts,
    categories.maintenanceCategoryId
  );
  const editor = useTransactionEditor(
    list.placeTransaction,
    list.removeTransaction,
    categories.loadCategories,
    cars.loadVehicles,
    categories.fuelCategoryId,
    cars.vehicles,
    categories.savingCategoryIds,
    accounts.accounts,
    categories.maintenanceCategoryId
  );
  const { scrollRef, sentinelRef } = useInfiniteScroll(list.loadMore, list.canLoadMore);

  return (
    // Full-height column so the table flexes to fill space and the
    // "Add transaction" card is pinned to the bottom of the viewport.
    <div className="transactions-layout d-flex flex-column">
      <h4 className="mb-3">Transactions</h4>

      <div className="mb-2">
        <TransactionFilterBar
          values={filterBar.filters}
          searchText={filterBar.searchText}
          typeOptions={filterBar.typeOptions}
          periodOptions={filterBar.periodOptions}
          categoryGroups={filterBar.categoryGroups}
          categoryButtonLabel={filterBar.categoryButtonLabel}
          isCategoryMenuOpen={filterBar.isCategoryMenuOpen}
          accountOptions={filterBar.accountOptions}
          carOptions={filterBar.carOptions}
          showCustomDates={filterBar.showCustomDates}
          isMoreOpen={filterBar.isMoreOpen}
          moreLabel={filterBar.moreLabel}
          problem={filterBar.problem}
          onChange={filterBar.handleFilterChange}
          onToggleCategoryMenu={() => filterBar.setIsCategoryMenuOpen(!filterBar.isCategoryMenuOpen)}
          onToggleCategory={filterBar.handleToggleCategory}
          onToggleMore={() => filterBar.setIsMoreOpen(!filterBar.isMoreOpen)}
        />
      </div>
      <div className="mb-2">
        <FilterChips
          chips={filterBar.chips}
          summaryLabel={list.summaryLabel}
          onRemove={(chip) => filterBar.handleRemoveChip(chip.without)}
          onClearAll={filterBar.handleClearAll}
        />
      </div>

      <ErrorAlert message={list.error} />
      <ErrorAlert message={categories.error} />
      <ErrorAlert message={editor.error} />
      <ErrorAlert message={cars.error} />
      <ErrorAlert message={accounts.error} />

      {/* Scroll container fills remaining height; the table scrolls internally
          and the sentinel below triggers infinite loading. */}
      <div ref={scrollRef} className="transactions-layout__scroll border rounded flex-grow-1 overflow-y-auto">
        <TransactionTable
          rows={list.rows}
          editingId={editor.editingId}
          rowProps={{
            categoryGroups: categories.categoryGroups,
            values: editor.editForm,
            fuel: editor.fuel,
            saving: editor.saving,
            maintenance: editor.maintenance,
            isSaving: editor.isSaving,
            isDeleting: editor.isDeleting,
            onChange: editor.handleEditFormChange,
            onSave: editor.handleSaveEdit,
            onCancel: () => editor.setEditing(null),
          }}
          onStartEdit={editor.handleStartEdit}
          onDelete={editor.handleDeleteTransaction}
        />

        {/* Infinite-scroll sentinel + loading indicator */}
        <div ref={sentinelRef} className="text-center py-3">
          {list.isLoading && <Spinner />}
          {list.showEndOfList && <span className="text-muted small">No more transactions</span>}
          {list.emptyLabel && <span className="text-muted">{list.emptyLabel}</span>}
        </div>
      </div>

      <div className="card mt-2">
        <div className="card-body">
          <h6 className="card-subtitle mb-3 text-muted">Add transaction</h6>
          <TransactionForm
            categoryGroups={categories.categoryGroups}
            values={addTx.addForm}
            fuel={addTx.fuel}
            saving={addTx.saving}
            maintenance={addTx.maintenance}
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
