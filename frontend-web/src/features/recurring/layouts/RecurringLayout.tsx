import RecurringForm from "../components/RecurringForm";
import RecurringList from "../components/RecurringList";
import { useRecurringEditor } from "../hooks/useRecurringEditor";
import { useRecurringList } from "../hooks/useRecurringList";
import { useRecurringOptions } from "../hooks/useRecurringOptions";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import Modal from "../../../shared/components/Modal";
import Spinner from "../../../shared/components/Spinner";

export default function RecurringLayout() {
  const list = useRecurringList();
  const options = useRecurringOptions();
  const editor = useRecurringEditor(list.placeItem, list.removeItem, options.savingCategoryIds, options.accounts);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="mb-0">Recurring</h4>
        <button className="btn btn-primary" onClick={editor.handleStartAdd}>
          Add recurring
        </button>
      </div>

      <ErrorAlert message={list.error} />
      <ErrorAlert message={options.error} />

      {list.isLoading && <Spinner className="d-flex justify-content-center py-4" />}

      {list.isEmpty && (
        <div className="card">
          <div className="card-body text-muted">
            Nothing repeats yet. Add things that come back on the same day every month or year, like a phone bill,
            a loan payment or your salary, and they'll be added to your transactions automatically on that day.
          </div>
        </div>
      )}

      {list.items.length > 0 && (
        <RecurringList
          items={list.items}
          togglingId={list.togglingId}
          onToggleActive={list.handleToggleActive}
          onEdit={editor.handleStartEdit}
        />
      )}

      <Modal isOpen={editor.isOpen} title={editor.title} onClose={() => editor.setIsOpen(false)}>
        <RecurringForm
          values={editor.form}
          categoryGroups={options.categoryGroups}
          frequencyOptions={editor.frequencyOptions}
          dayOptions={editor.dayOptions}
          yearOptions={editor.yearOptions}
          dayLabel={editor.dayLabel}
          monthOptions={editor.monthOptions}
          endsOptions={editor.endsOptions}
          isYearly={editor.isYearly}
          showEndMonth={editor.showEndMonth}
          showPayments={editor.showPayments}
          dayHint={editor.dayHint}
          paymentsHint={editor.paymentsHint}
          summary={editor.summary}
          scheduleProblem={editor.scheduleProblem}
          showAccount={editor.showAccount}
          accountOptions={editor.accountOptions}
          noAccounts={editor.noAccounts}
          changesHint={editor.changesHint}
          submitLabel={editor.submitLabel}
          isEditing={editor.isEditing}
          deleteLabel={editor.deleteLabel}
          deleteHint={editor.deleteHint}
          isSaving={editor.isSaving}
          error={editor.error}
          onChange={editor.handleFormChange}
          onSubmit={editor.handleSaveRecurring}
          onDelete={editor.handleDeleteRecurring}
          onCancel={() => editor.setIsOpen(false)}
        />
      </Modal>
    </div>
  );
}
