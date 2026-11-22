import { useEffect, useState } from "react";
import {
  CATEGORY_BREAKDOWN_TYPES,
  type CategoryBreakdownType,
  type GetCategoryBreakdownResponse,
} from "@project/shared-types/dashboard";
import { getCategoryBreakdown } from "../api/dashboardApi";
import { OTHER_ID, sliceIdOf, toBreakdownRows, toDonutSlices } from "../utils/categoryChart";
import { formatAmount } from "../../../shared/utils/format";
import { formatMonth, toApiMonth } from "../../../shared/utils/month";
import { getErrorMessage } from "../../../lib/getErrorMessage";

const TYPE_LABELS: Record<CategoryBreakdownType, string> = { EXPENSE: "Expense", INCOME: "Income" };

// The By category section: a donut and a ranked list of the selected month's
// ("YYYY-MM", null = all time) expenses or income per category.
export function useDashboardCategories(selectedMonth: string | null) {
  const [type, setType] = useState<CategoryBreakdownType>("EXPENSE");
  const [data, setData] = useState<GetCategoryBreakdownResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  // The slice (category id or "other") under the pointer, null when none.
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    // Ignore an older month's (or type's) data arriving after a newer pick.
    let ignore = false;

    const fetchBreakdown = async () => {
      try {
        setIsLoading(true);
        setError("");
        const result = await getCategoryBreakdown(type, selectedMonth ? toApiMonth(selectedMonth) : undefined);
        if (!ignore) setData(result);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err, "Failed to load the category breakdown"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchBreakdown();
    return () => {
      ignore = true;
    };
  }, [type, selectedMonth]);

  const slices = data ? toDonutSlices(data) : [];
  const categories = data?.categories ?? [];
  const active = slices.find((s) => s.id === activeId) ?? null;

  // What the centre of the ring shows: the slice under the pointer, or the total.
  const activeTotal = active
    ? categories.filter((c) => sliceIdOf(c) === active.id).reduce((sum, c) => sum + c.total, 0)
    : 0;
  const activeShare = active && data && data.total > 0 ? Math.round((activeTotal / data.total) * 1000) / 10 : 0;
  const totalWord = type === "EXPENSE" ? "spent" : "earned";
  const period = selectedMonth ? formatMonth(selectedMonth) : "all time";

  return {
    type,
    setType,
    setActiveId,
    typeOptions: CATEGORY_BREAKDOWN_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })),
    slices: slices.map((s) => ({ ...s, isActive: s.id === activeId, isDimmed: activeId !== null && s.id !== activeId })),
    rows: toBreakdownRows(categories).map((r, i) => {
      const sliceId = sliceIdOf(categories[i]);
      return { ...r, sliceId, isActive: sliceId === activeId };
    }),
    centerValue: active ? formatAmount(activeTotal) : formatAmount(data?.total ?? 0),
    centerLabel: active ? `${active.label} · ${activeShare}%` : totalWord,
    chartLabel: `${TYPE_LABELS[type]} by category, ${period}`,
    otherNote: slices.some((s) => s.id === OTHER_ID)
      ? "Categories past the 8th colour share the grey Other slice."
      : "",
    isEmpty: data !== null && categories.length === 0,
    emptyLabel: `No ${type === "EXPENSE" ? "expenses" : "income"} in ${period}.`,
    hasData: data !== null,
    isLoading,
    error,
  };
}
