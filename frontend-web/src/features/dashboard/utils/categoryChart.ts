import type { CategoryBreakdownItem, GetCategoryBreakdownResponse } from "@project/shared-types/dashboard";
import { formatAmount } from "../../../shared/utils/format";

// Categorical palette (8 slots, checked with the dataviz palette validator on a
// white surface: colour-blind separation passes; slots 3, 4 and 5 are under 3:1
// contrast, so every slice is also named in the list next to the donut).
export const CATEGORY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"];
export const OTHER_COLOR = "#a3a29c";

/** A category's colour: its slot (1-8) in the palette, grey past the 8th. */
export const categoryColor = (slot: number | null) => (slot === null ? OTHER_COLOR : CATEGORY_COLORS[slot - 1]);

export const OTHER_ID = "other";

// Donut geometry, in SVG user units (the viewBox is 0 0 120 120).
export const DONUT_RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
// The 2px surface gap between slices.
const GAP = 2;

export interface DonutSlice {
  id: string;
  label: string;
  color: string;
  /** stroke-dasharray / stroke-dashoffset of this arc on the ring. */
  dashArray: string;
  dashOffset: number;
}

export interface BreakdownRow {
  id: string;
  label: string;
  color: string;
  amountLabel: string;
  shareLabel: string;
  countLabel: string;
}

/**
 * Slices for the ring: every category with a colour slot (up to 8), and one
 * grey "Other" slice for categories past the 8th. Starts at 12 o'clock,
 * clockwise, largest first (the list order).
 */
export const toDonutSlices = (data: GetCategoryBreakdownResponse): DonutSlice[] => {
  if (data.total <= 0) return [];

  const colored = data.categories.filter((c) => c.color_slot !== null);
  const otherTotal = data.categories.filter((c) => c.color_slot === null).reduce((sum, c) => sum + c.total, 0);
  const parts = [
    ...colored.map((c) => ({ id: c.category_id, label: c.category_name, total: c.total, color: categoryColor(c.color_slot) })),
    ...(otherTotal > 0 ? [{ id: OTHER_ID, label: "Other", total: otherTotal, color: OTHER_COLOR }] : []),
  ];

  // A single slice is a full ring, with no gap.
  const gap = parts.length > 1 ? GAP : 0;
  let start = 0;
  return parts.map((p) => {
    const length = (p.total / data.total) * CIRCUMFERENCE;
    // Tiny slices keep at least a sliver so they stay visible.
    const drawn = Math.max(length - gap, 0.75);
    const slice = {
      id: p.id,
      label: p.label,
      color: p.color,
      dashArray: `${drawn} ${CIRCUMFERENCE - drawn}`,
      dashOffset: -start,
    };
    start += length;
    return slice;
  });
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const toBreakdownRows = (categories: CategoryBreakdownItem[]): BreakdownRow[] =>
  categories.map((c) => ({
    id: c.category_id,
    label: c.category_name,
    color: categoryColor(c.color_slot),
    amountLabel: formatAmount(c.total),
    shareLabel: `${c.share}%`,
    countLabel: plural(c.transaction_count, "transaction"),
  }));

/** The slice a list row belongs to: its own, or "Other" past the 8th colour. */
export const sliceIdOf = (c: CategoryBreakdownItem) => (c.color_slot === null ? OTHER_ID : c.category_id);
