import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import { RECURRING_DESCRIPTION_MAX_LENGTH, type RecurringFrequency } from "@project/shared-types/recurring";
import type { EndsChoice, RecurringFormValues } from "../utils/recurringForm";
import type { CategoryGroup } from "../../../shared/utils/categoryTypes";
import CategoryOptions from "../../../shared/components/CategoryOptions";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import SubmitButton from "../../../shared/components/SubmitButton";

type Option<T extends string = string> = { value: T; label: string };

interface RecurringFormProps {
  values: RecurringFormValues;
  categoryGroups: CategoryGroup<{ id: string; category_name: string }>[];
  frequencyOptions: Option<RecurringFrequency>[];
  dayOptions: Option[];
  monthOptions: Option[];
  endsOptions: Option<EndsChoice>[];
  yearOptions: Option[];
  isYearly: boolean;
  dayLabel: string;
  showEndMonth: boolean;
  showPayments: boolean;
  dayHint: string;
  paymentsHint: string;
  summary: string;
  scheduleProblem: string;
  showAccount: boolean;
  accountOptions: Option[];
  noAccounts: boolean;
  changesHint: string;
  submitLabel: string;
  isEditing: boolean;
  deleteLabel: string;
  deleteHint: string;
  isSaving: boolean;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onDelete: () => void;
  onCancel: () => void;
}

export default function RecurringForm({
  values,
  categoryGroups,
  frequencyOptions,
  dayOptions,
  monthOptions,
  endsOptions,
  yearOptions,
  isYearly,
  dayLabel,
  showEndMonth,
  showPayments,
  dayHint,
  paymentsHint,
  summary,
  scheduleProblem,
  showAccount,
  accountOptions,
  noAccounts,
  changesHint,
  submitLabel,
  isEditing,
  deleteLabel,
  deleteHint,
  isSaving,
  error,
  onChange,
  onSubmit,
  onDelete,
  onCancel,
}: RecurringFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <ErrorAlert message={error} />

      <div className="mb-3">
        <label htmlFor="recurring_description" className="form-label">Description</label>
        <input
          id="recurring_description"
          name="description"
          type="text"
          className="form-control"
          value={values.description}
          maxLength={RECURRING_DESCRIPTION_MAX_LENGTH}
          onChange={onChange}
          placeholder="e.g. Umobile, PTPTN, Salary"
          autoFocus
        />
      </div>

      <div className="row g-3 mb-3">
        <div className="col-sm-7">
          <label htmlFor="recurring_category" className="form-label">Category</label>
          <select id="recurring_category" name="category_id" className="form-select" value={values.category_id} onChange={onChange}>
            <option value="">Choose a category...</option>
            <CategoryOptions groups={categoryGroups} />
          </select>
        </div>
        <div className="col-sm-5">
          <label htmlFor="recurring_amount" className="form-label">Amount (RM)</label>
          <input
            id="recurring_amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            className="form-control"
            value={values.amount}
            onChange={onChange}
          />
        </div>
      </div>

      {showAccount && (
        <div className="mb-3">
          <label htmlFor="recurring_account" className="form-label">Account</label>
          <select
            id="recurring_account"
            name="saving_account_id"
            className="form-select"
            value={values.saving_account_id}
            onChange={onChange}
          >
            <option value="">None</option>
            {accountOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {noAccounts && (
            <div className="form-text">
              No accounts yet. <Link to="/accounts">Add one</Link> to track where your savings go.
            </div>
          )}
        </div>
      )}

      <div className="row g-3 mb-2">
        <div className="col-sm-4">
          <label htmlFor="recurring_frequency" className="form-label">Repeats</label>
          <select id="recurring_frequency" name="frequency" className="form-select" value={values.frequency} onChange={onChange}>
            {frequencyOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-sm-3">
          <label htmlFor="recurring_day" className="form-label">{dayLabel}</label>
          <select id="recurring_day" name="day_of_month" className="form-select" value={values.day_of_month} onChange={onChange}>
            {dayOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {isYearly && (
          <div className="col-sm-5">
            <label htmlFor="recurring_month_of_year" className="form-label">Month</label>
            <select
              id="recurring_month_of_year"
              name="month_of_year"
              className="form-select"
              value={values.month_of_year}
              onChange={onChange}
            >
              {monthOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {dayHint && <div className="form-text mb-2">{dayHint}</div>}

      <div className="row g-3 mb-2">
        <div className="col-sm-4">
          {isYearly ? (
            <>
              <label htmlFor="recurring_start_year" className="form-label">From year</label>
              <select id="recurring_start_year" name="start_year" className="form-select" value={values.start_year} onChange={onChange}>
                {yearOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <label htmlFor="recurring_start_month" className="form-label">From month</label>
              <input
                id="recurring_start_month"
                name="start_month"
                type="month"
                className="form-control"
                value={values.start_month}
                onChange={onChange}
                placeholder="YYYY-MM"
              />
            </>
          )}
        </div>
        <div className="col-sm-4">
          <label htmlFor="recurring_ends" className="form-label">Ends</label>
          <select id="recurring_ends" name="ends" className="form-select" value={values.ends} onChange={onChange}>
            {endsOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        {showEndMonth && (
          <div className="col-sm-4">
            {isYearly ? (
              <>
                <label htmlFor="recurring_end_year" className="form-label">Until year</label>
                <select id="recurring_end_year" name="end_year" className="form-select" value={values.end_year} onChange={onChange}>
                  <option value="">Choose a year...</option>
                  {yearOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor="recurring_end_month" className="form-label">Until month</label>
                <input
                  id="recurring_end_month"
                  name="end_month"
                  type="month"
                  className="form-control"
                  value={values.end_month}
                  min={values.start_month}
                  onChange={onChange}
                  placeholder="YYYY-MM"
                />
              </>
            )}
          </div>
        )}
        {showPayments && (
          <div className="col-sm-4">
            <label htmlFor="recurring_payments" className="form-label">Payments</label>
            <input
              id="recurring_payments"
              name="payments"
              type="number"
              min="1"
              step="1"
              className="form-control"
              value={values.payments}
              onChange={onChange}
            />
            <div className="form-text">{paymentsHint}</div>
          </div>
        )}
      </div>

      {summary && <div className="alert alert-light border py-2 small mb-2">{summary}</div>}
      {scheduleProblem && <div className="form-text text-danger mb-2">{scheduleProblem}</div>}
      {changesHint && <div className="form-text mb-1">{changesHint}</div>}

      {isEditing && (
        <div className="border-top pt-3 mt-3 mb-3">
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={onDelete} disabled={isSaving}>
            {deleteLabel}
          </button>
          {deleteHint && <div className="form-text">{deleteHint}</div>}
        </div>
      )}

      <div className="d-flex justify-content-end gap-2 mt-3">
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <SubmitButton label={submitLabel} loadingLabel="Saving..." isLoading={isSaving} />
      </div>
    </form>
  );
}
