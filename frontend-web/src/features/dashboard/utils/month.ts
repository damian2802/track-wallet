// Months are "YYYY-MM" strings in state (null = all time).

const pad = (n: number) => String(n).padStart(2, "0");

const toMonth = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

const parseMonth = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1);
};

export const currentMonth = () => toMonth(new Date());

// "2026-11" + (-1) → "2026-10", across year boundaries too.
export const shiftMonth = (month: string, by: number) => {
  const date = parseMonth(month);
  return toMonth(new Date(date.getFullYear(), date.getMonth() + by, 1));
};

// "2026-11" → "November 2026"
export const formatMonth = (month: string) =>
  parseMonth(month).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

// "2026-11" → "2026-11-01", the date the backend's ?month expects.
export const toApiMonth = (month: string) => `${month}-01`;
