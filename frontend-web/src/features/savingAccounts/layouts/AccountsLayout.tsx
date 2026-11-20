import AccountForm from "../components/AccountForm";
import AccountList from "../components/AccountList";
import AccountTransactionTable from "../components/AccountTransactionTable";
import ValuationForm from "../components/ValuationForm";
import ValuationTable from "../components/ValuationTable";
import { useAccountEditor } from "../hooks/useAccountEditor";
import { useAccountList } from "../hooks/useAccountList";
import { useAccountTransactions } from "../hooks/useAccountTransactions";
import { useValuations } from "../hooks/useValuations";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import Modal from "../../../shared/components/Modal";
import Spinner from "../../../shared/components/Spinner";
import StatCards from "../../../shared/components/StatCards";
import { useInfiniteScroll } from "../../../shared/hooks/useInfiniteScroll";
import "../styles/AccountsLayout.css";

export default function AccountsLayout() {
  const list = useAccountList();
  const editor = useAccountEditor(list.placeAccount, list.removeAccount);
  const values = useValuations(list.selectedAccountId, list.placeAccount);
  const moves = useAccountTransactions(list.selectedAccountId);
  const { scrollRef: valuesScrollRef, sentinelRef: valuesSentinelRef } = useInfiniteScroll(
    values.loadMore,
    values.canLoadMore
  );
  const { scrollRef: movesScrollRef, sentinelRef: movesSentinelRef } = useInfiniteScroll(
    moves.loadMore,
    moves.canLoadMore
  );

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="mb-0">Accounts</h4>
        <button className="btn btn-primary" onClick={editor.handleStartAdd}>
          Add account
        </button>
      </div>

      <ErrorAlert message={list.error} />

      {list.isLoading && <Spinner className="d-flex justify-content-center py-4" />}

      {list.isEmpty && (
        <div className="card">
          <div className="card-body text-muted">
            No accounts yet. Add the places you put money away (ASNB, Moomoo, BSN...), then pick a
            <strong> Saving</strong> category when you add a transaction to deposit into or withdraw from one.
          </div>
        </div>
      )}

      {list.accounts.length > 0 && (
        <>
          <div className="mb-4">
            <StatCards items={list.totalItems} />
          </div>

          <div className="row g-4">
            <div className="col-lg-5">
              <AccountList items={list.items} onSelect={list.setSelectedId} onEdit={editor.handleStartEdit} />
            </div>

            {list.selectedAccount && (
              <div className="col-lg-7">
                <h5 className="mb-3">{list.title}</h5>
                <StatCards items={list.selectedItems} />

                <h6 className="mt-4 mb-2">Values</h6>
                <ErrorAlert message={values.error} />
                <div className="mb-2">
                  <ValuationForm
                    values={values.form}
                    isSaving={values.isSaving}
                    onChange={values.handleFormChange}
                    onSubmit={values.handleAddValuation}
                  />
                </div>
                <div ref={valuesScrollRef} className="accounts-layout__list border rounded overflow-y-auto">
                  {values.isEmpty ? (
                    <p className="text-muted p-3 mb-0">
                      No values yet. Enter what the account is worth now and then, from its app or statement.
                    </p>
                  ) : (
                    <ValuationTable rows={values.rows} isSaving={values.isSaving} onDelete={values.handleDeleteValuation} />
                  )}
                  <div ref={valuesSentinelRef} className="text-center py-2">
                    {values.isLoading && <Spinner />}
                  </div>
                </div>

                <h6 className="mt-4 mb-2">Deposits &amp; withdrawals</h6>
                <ErrorAlert message={moves.error} />
                <div ref={movesScrollRef} className="accounts-layout__list border rounded overflow-y-auto">
                  {moves.isEmpty ? (
                    <p className="text-muted p-3 mb-0">
                      Nothing yet. Add a transaction in a Saving category and pick this account.
                    </p>
                  ) : (
                    <AccountTransactionTable rows={moves.rows} />
                  )}
                  <div ref={movesSentinelRef} className="text-center py-2">
                    {moves.isLoading && <Spinner />}
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <Modal isOpen={editor.isOpen} title={editor.title} onClose={() => editor.setIsOpen(false)}>
        <AccountForm
          values={editor.form}
          accountTypeOptions={editor.accountTypeOptions}
          submitLabel={editor.submitLabel}
          isEditing={editor.isEditing}
          archiveLabel={editor.archiveLabel}
          archiveHint={editor.archiveHint}
          canDelete={editor.canDelete}
          deleteHint={editor.deleteHint}
          isSaving={editor.isSaving}
          error={editor.error}
          onChange={editor.handleFormChange}
          onSubmit={editor.handleSaveAccount}
          onToggleArchive={editor.handleToggleArchive}
          onDelete={editor.handleDeleteAccount}
          onCancel={() => editor.setIsOpen(false)}
        />
      </Modal>
    </div>
  );
}
