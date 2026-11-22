import type { GetUpcomingRecurringResponse, UpcomingRecurringItem } from "@project/shared-types/recurring";
import { formatAmount } from "../../../shared/utils/format";
import { CATEGORY_TYPE_TEXT_CLASS } from "../../../shared/utils/categoryTypes";
import type { StatItem } from "../../../shared/components/StatCards";
import { formatDay } from "../../recurring/utils/recurringView";

export interface UpcomingItemView {
  id: string;
  description: string;
  categoryLabel: string;
  dueLabel: string;
  amountLabel: string;
  amountClass: string;
}

export const toUpcomingItems = (items: UpcomingRecurringItem[]): UpcomingItemView[] =>
  items.map((i) => ({
    id: i.recurring_id,
    description: i.description,
    categoryLabel: i.category_name,
    dueLabel: formatDay(i.due_date),
    amountLabel: formatAmount(i.amount),
    amountClass: CATEGORY_TYPE_TEXT_CLASS[i.category_type],
  }));

// This month's recurring income, expenses and savings, whether added yet or not.
export const toUpcomingTotals = (d: GetUpcomingRecurringResponse): StatItem[] => [
  { title: "Recurring income", value: formatAmount(d.month_income), hint: "This month", variant: "success" },
  { title: "Recurring expenses", value: formatAmount(d.month_expense), hint: "This month", variant: "danger" },
  { title: "Recurring savings", value: formatAmount(d.month_saving), hint: "This month", variant: "info" },
];
