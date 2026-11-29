import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type {
  PreviewRecurringDto,
  PreviewRecurringResponse,
  RecurringTransaction,
} from "@project/shared-types/recurring";
import type { SavingAccount } from "@project/shared-types/savingAccounts";
import { addRecurring, deleteRecurring, previewRecurring, updateRecurring } from "../api/recurringApi";
import {
  dayOptions,
  emptyRecurringForm,
  endsOptions,
  frequencyOptions,
  localToday,
  monthOptions,
  yearOptions,
  scheduleError,
  scheduleSummary,
  toAddPayload,
  toPreviewQuery,
  toUpdatePayload,
  validateRecurringForm,
  valuesFromRecurring,
} from "../utils/recurringForm";
import { getErrorMessage } from "../../../lib/getErrorMessage";

// Wait this long after the last change before asking the backend for the dates.
const PREVIEW_DELAY_MS = 300;

// The preview for one set of inputs (`key`): its dates, or the backend's message for them.
interface PreviewState {
  key: string;
  data: PreviewRecurringResponse | null;
  error: string;
}

// Add/edit dialog, with delete for an existing item. `editing` is null when adding.
export function useRecurringEditor(
  placeItem: (saved: RecurringTransaction) => void,
  removeItem: (id: string) => void,
  savingCategoryIds: string[],
  accounts: SavingAccount[]
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [form, setForm] = useState(() => emptyRecurringForm(localToday()));
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const today = localToday();
  const isSavingCategory = savingCategoryIds.includes(form.category_id);
  const isYearly = form.frequency === "YEARLY";

  // The dates come from the backend; a string key so the effect only reruns when the inputs change.
  const previewQuery = isOpen ? toPreviewQuery(form, editing) : null;
  const previewKey = previewQuery === null ? null : JSON.stringify(previewQuery);
  // Only the preview of the current inputs counts, never one of older inputs.
  const currentPreview = preview !== null && preview.key === previewKey ? preview : null;

  useEffect(() => {
    if (previewKey === null) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await previewRecurring(JSON.parse(previewKey) as PreviewRecurringDto, controller.signal);
        setPreview({ key: previewKey, data, error: "" });
      } catch (err) {
        if (controller.signal.aborted) return;
        setPreview({ key: previewKey, data: null, error: getErrorMessage(err, "Couldn't work out the dates") });
      }
    }, PREVIEW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [previewKey]);

  const handleStartAdd = () => {
    setEditing(null);
    setForm(emptyRecurringForm(today));
    setIsConfirmingDelete(false);
    setError("");
    setIsOpen(true);
  };

  const handleStartEdit = (item: RecurringTransaction) => {
    setEditing(item);
    setForm(valuesFromRecurring(item));
    setIsConfirmingDelete(false);
    setError("");
    setIsOpen(true);
  };

  const handleFormChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveRecurring = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateRecurringForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      // "After N payments" is saved as the end month of the Nth date, which the backend works out.
      const paymentsEndMonth =
        form.ends === "AFTER" && previewQuery !== null
          ? (currentPreview?.data ?? (await previewRecurring(previewQuery))).end_month
          : null;
      const saved = editing
        ? await updateRecurring(toUpdatePayload(editing, form, isSavingCategory, paymentsEndMonth))
        : await addRecurring(toAddPayload(form, isSavingCategory, paymentsEndMonth));
      placeItem(saved);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save recurring item"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecurring = async () => {
    if (!editing) return;
    if (!isConfirmingDelete) {
      setIsConfirmingDelete(true);
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const deleted = await deleteRecurring(editing.id);
      removeItem(deleted.recurring_id);
      setIsOpen(false);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete recurring item"));
    } finally {
      setIsSaving(false);
    }
  };

  // An archived account stays pickable for the item already linked to it.
  const pickableAccounts = accounts.filter((a) => !a.archived || a.id === editing?.saving_account_id);

  return {
    isOpen,
    setIsOpen,
    form,
    isSaving,
    error,
    title: editing ? "Edit recurring item" : "Add recurring item",
    submitLabel: editing ? "Save" : "Add",
    frequencyOptions,
    dayOptions,
    monthOptions,
    endsOptions: endsOptions(form.frequency),
    // Years for a yearly item's From / Until pickers (an older year being edited stays pickable).
    yearOptions: yearOptions(today, form.start_year, form.end_year),
    isYearly,
    dayLabel: isYearly ? "On" : "On day",
    showEndMonth: form.ends === "ON",
    showPayments: form.ends === "AFTER",
    showAccount: isSavingCategory,
    accountOptions: pickableAccounts.map((a) => ({ value: a.id, label: a.archived ? `${a.name} (archived)` : a.name })),
    noAccounts: pickableAccounts.length === 0,
    dayHint: !isYearly
      ? Number(form.day_of_month) > 28
        ? "Months without this day use their last day (e.g. 28 Feb)."
        : ""
      : form.day_of_month === "29" && form.month_of_year === "2"
        ? "In years without 29 February, it's added on 28 February."
        : "",
    paymentsHint: editing ? "Counted from the next one." : "Counted from the first one.",
    summary: scheduleSummary(form, currentPreview?.data ?? null, editing),
    // Shown live under the dates, so a wrong end month is visible before saving.
    scheduleProblem: scheduleError(form) ?? currentPreview?.error ?? "",
    changesHint: editing ? "Changes apply to the next transactions; ones already added stay as they are." : "",
    isEditing: editing !== null,
    isConfirmingDelete,
    deleteLabel: isConfirmingDelete ? "Yes, delete it" : "Delete",
    deleteHint: isConfirmingDelete ? "Transactions it already added are kept." : "",
    handleStartAdd,
    handleStartEdit,
    handleFormChange,
    handleSaveRecurring,
    handleDeleteRecurring,
  };
}
