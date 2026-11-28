// backend\src\api\recurring\services\recurringServices.ts
import * as repo from "../repositories/recurringRepos.js";
import * as categoryService from "../../categories/services/categoryServices.js";
import * as savingAccountService from "../../savingAccounts/services/savingAccountServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  addDays,
  dueDateInMonth,
  listDueDates,
  nextDueDate,
  toScheduleRule,
  maxDaysInMonth,
  MONTH_NAMES,
  type ScheduleMonths,
  todayInMalaysia,
} from "../utils/schedule.js";
import {
  AddRecurringDto,
  DeleteRecurringResponse,
  GetUpcomingRecurringDto,
  GetUpcomingRecurringResponse,
  PreviewRecurringDto,
  PreviewRecurringResponse,
  RecurringTransaction,
  UpdateRecurringDto,
} from "@project/shared-types/recurring";

export const getRecurring = async (user_id: string): Promise<RecurringTransaction[]> =>
  repo.getRecurring(user_id);

export const getRecurringById = async (user_id: string, id: number): Promise<RecurringTransaction> => {
  const result = await repo.getRecurringById(user_id, id);
  if (!result) throw new HttpError(404, "Recurring item not found");

  return result;
};

/**
 * Checks the category (the user's, not Fuel) and the saving account (the
 * user's, only on a SAVING category). Returns the account to save: moving the
 * item off a SAVING category clears it. `keptAccountId` is the account the
 * item already has, which may stay linked even if it was archived since.
 */
const checkCategoryAndAccount = async (
  user_id: string,
  category_id: number,
  saving_account_id: number | null,
  keptAccountId: string | null
): Promise<number | null> => {
  const meta = await categoryService.getUserCategoryMeta(user_id, category_id);
  if (meta.category_key === "FUEL") {
    throw new HttpError(422, "Fuel transactions can't repeat");
  }

  if (saving_account_id === null) return null;

  if (meta.category_type !== "SAVING") {
    throw new HttpError(422, "A saving account can only be set on a Saving category");
  }
  const account = await savingAccountService.getSavingAccountById(user_id, saving_account_id);
  if (account.archived && account.id !== keptAccountId) {
    throw new HttpError(422, "This account is archived");
  }

  return saving_account_id;
};

/**
 * Checks the schedule as a whole (the controller has checked each field):
 * the end month isn't before the start month, a yearly item has its month,
 * and a yearly day exists in that month (29 February is fine). Returns the
 * month to save (null for MONTHLY).
 */
const checkSchedule = (s: ScheduleMonths): number | null => {
  if (s.end_month !== null && s.end_month < s.start_month) {
    throw new HttpError(400, "End month can't be before the start month");
  }
  if (s.frequency === "MONTHLY") return null;

  if (s.month_of_year === null) {
    throw new HttpError(400, "A yearly item needs the month it repeats in");
  }
  const maxDays = maxDaysInMonth(s.month_of_year);
  if (s.day_of_month > maxDays) {
    throw new HttpError(400, `${MONTH_NAMES[s.month_of_year - 1]} has only ${maxDays} days`);
  }
  return s.month_of_year;
};

// The date an existing item's next run is worked out from: today, but never a date it already added.
const firstRunFrom = (last_run_date: string | null, today: string) => {
  if (last_run_date === null) return today;
  const afterLastRun = addDays(last_run_date, 1);
  return afterLastRun > today ? afterLastRun : today;
};

// Enough dates to count any end month the form allows (monthly for 100 years).
const MAX_PREVIEW_DATES = 1200;
const PREVIEW_SHOWN_DATES = 4;

/**
 * The dates an item set up like `dto` would be added on, with the same rules
 * as create/update and the scheduler: from today for a new item, and for an
 * edit (`dto.id`) from today but never a date already added.
 */
export const previewRecurring = async (
  user_id: string,
  dto: PreviewRecurringDto
): Promise<PreviewRecurringResponse> => {
  const today = todayInMalaysia();
  const existing = dto.id === undefined ? null : await getRecurringById(user_id, dto.id);
  const from = existing === null ? today : firstRunFrom(existing.last_run_date, today);

  const schedule: ScheduleMonths = {
    frequency: dto.frequency,
    day_of_month: dto.day_of_month,
    month_of_year: dto.month_of_year,
    start_month: dto.start_month,
    end_month: dto.end_month,
  };
  const month_of_year = checkSchedule(schedule);
  const rule = toScheduleRule({ ...schedule, month_of_year });

  if (dto.payments === undefined && dto.end_month === null) {
    const dates = listDueDates(rule, from, 1);
    return { dates, count: null, last_date: null, end_month: null };
  }

  const all = listDueDates(rule, from, dto.payments ?? MAX_PREVIEW_DATES);
  const last_date = all.length === 0 ? null : all[all.length - 1];
  return {
    dates: all.slice(0, PREVIEW_SHOWN_DATES),
    count: all.length,
    last_date,
    end_month: dto.payments === undefined ? dto.end_month : last_date === null ? null : last_date.slice(0, 7),
  };
};

export const addRecurring = async (user_id: string, dto: AddRecurringDto): Promise<RecurringTransaction> => {
  const today = todayInMalaysia();
  const schedule: ScheduleMonths = {
    frequency: dto.frequency,
    day_of_month: dto.day_of_month,
    month_of_year: dto.month_of_year,
    start_month: dto.start_month,
    end_month: dto.end_month,
  };
  const month_of_year = checkSchedule(schedule);
  const saving_account_id = await checkCategoryAndAccount(user_id, dto.category_id, dto.saving_account_id, null);

  const rule = toScheduleRule({ ...schedule, month_of_year });
  // No back-fill: the first one is the first due date from today on.
  const next_run_date = nextDueDate(rule, today);

  const row: repo.RecurringWrite = {
    category_id: dto.category_id,
    description: dto.description,
    amount: dto.amount,
    frequency: dto.frequency,
    day_of_month: dto.day_of_month,
    month_of_year,
    start_date: rule.start_date,
    end_date: rule.end_date,
    next_run_date,
    active: true,
    saving_account_id,
  };

  const saved = await repo.addRecurring(user_id, row);

  return getRecurringById(user_id, Number(saved.id));
};

export const updateRecurring = async (user_id: string, dto: UpdateRecurringDto): Promise<RecurringTransaction> => {
  const today = todayInMalaysia();
  const existing = await getRecurringById(user_id, dto.id);

  const category_id = dto.category_id ?? Number(existing.category_id);
  const frequency = dto.frequency ?? existing.frequency;
  const schedule: ScheduleMonths = {
    frequency,
    day_of_month: dto.day_of_month ?? existing.day_of_month,
    month_of_year: dto.month_of_year === undefined ? existing.month_of_year : dto.month_of_year,
    start_month: dto.start_month ?? existing.start_month,
    end_month: dto.end_month === undefined ? existing.end_month : dto.end_month,
  };
  const month_of_year = checkSchedule(schedule);
  const active = dto.active ?? existing.active;
  const requestedAccount =
    dto.saving_account_id === undefined
      ? existing.saving_account_id === null ? null : Number(existing.saving_account_id)
      : dto.saving_account_id;

  // When only the category changes (and the account isn't sent), an account
  // that no longer fits is dropped rather than rejected.
  let accountToCheck = requestedAccount;
  if (dto.saving_account_id === undefined && dto.category_id !== undefined && accountToCheck !== null) {
    const meta = await categoryService.getUserCategoryMeta(user_id, category_id);
    if (meta.category_type !== "SAVING") accountToCheck = null;
  }
  const saving_account_id = await checkCategoryAndAccount(
    user_id,
    category_id,
    accountToCheck,
    existing.saving_account_id
  );

  const rule = toScheduleRule({ ...schedule, month_of_year });
  const scheduleChanged =
    frequency !== existing.frequency ||
    schedule.day_of_month !== existing.day_of_month ||
    month_of_year !== existing.month_of_year ||
    schedule.start_month !== existing.start_month ||
    schedule.end_month !== existing.end_month;
  const reactivated = active && !existing.active;

  let next_run_date = existing.next_run_date;
  if (scheduleChanged || reactivated) {
    next_run_date = nextDueDate(rule, firstRunFrom(existing.last_run_date, today));
  }

  const row: repo.RecurringWrite = {
    category_id,
    description: dto.description ?? existing.description,
    amount: dto.amount ?? Number(existing.amount),
    frequency,
    day_of_month: schedule.day_of_month,
    month_of_year,
    start_date: rule.start_date,
    end_date: rule.end_date,
    next_run_date,
    active,
    saving_account_id,
  };

  const saved = await repo.updateRecurring(user_id, dto.id, row);
  if (!saved) throw new HttpError(404, "Recurring item not found");

  return getRecurringById(user_id, dto.id);
};

export const deleteRecurring = async (user_id: string, id: number): Promise<DeleteRecurringResponse> => {
  const result = await repo.deleteRecurring(user_id, id);
  if (!result) throw new HttpError(404, "Recurring item not found");

  return { recurring_id: result.id };
};

export const getUpcomingRecurring = async (
  user_id: string,
  dto: GetUpcomingRecurringDto
): Promise<GetUpcomingRecurringResponse> => {
  const today = todayInMalaysia();
  const all = await repo.getRecurring(user_id);
  const active = all.filter((r) => r.active);
  const lastDay = addDays(today, dto.days - 1);
  const month = `${today.slice(0, 7)}-01`;

  const items = active
    // A date before today is one the scheduler hasn't added yet (it runs hourly), so it's still upcoming.
    .filter((r) => r.next_run_date !== null && r.next_run_date <= lastDay)
    .map((r) => ({
      recurring_id: r.id,
      description: r.description,
      category_name: r.category_name,
      category_type: r.category_type,
      amount: r.amount,
      due_date: r.next_run_date as string,
    }))
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || Number(a.recurring_id) - Number(b.recurring_id));

  const totals = { INCOME: 0, EXPENSE: 0, SAVING: 0 };
  for (const r of active) {
    if (dueDateInMonth(toScheduleRule(r), month) !== null) totals[r.category_type] += Number(r.amount);
  }
  const round = (n: number) => Math.round(n * 100) / 100;

  return {
    items,
    month,
    month_income: round(totals.INCOME),
    month_expense: round(totals.EXPENSE),
    month_saving: round(totals.SAVING),
  };
};

// How many due items one pass handles, and a cap on passes (each pass moves
// every due item on by one date; 600 monthly dates is 50 years of catch-up).
const DUE_BATCH = 500;
const MAX_PASSES = 600;

/**
 * Adds a transaction for every due date up to `today`, for every user,
 * catching up dates missed while the server was down. Safe to run at any time
 * and more than once: a date is only ever added once. One failing item is
 * logged and skipped, not stopping the others. Returns how many were added.
 */
export const createDueTransactions = async (): Promise<number> => {
  const today = todayInMalaysia();
  let created = 0;
  const failed = new Set<string>();

  // Each pass moves every due item on by one date, so items that missed
  // several dates come back in the next pass until they're up to date.
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const due = (await repo.getDueRecurring(today, DUE_BATCH)).filter((r) => !failed.has(r.id));
    if (due.length === 0) break;

    let progressed = false;
    for (const item of due) {
      try {
        const next = nextDueDate(item, addDays(item.next_run_date, 1));
        const added = await repo.addDueTransaction(item.user_id, Number(item.id), item.next_run_date, next);
        if (added) created += 1;
        progressed = true;
      } catch (err) {
        failed.add(item.id);
        console.error(`createDueTransactions: recurring ${item.id}: ${errorMessage(err)}`);
      }
    }
    if (!progressed) break;
  }

  return created;
};
