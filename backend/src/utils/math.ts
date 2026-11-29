// Small number helpers shared by the modules' calculations.

/** n rounded to `decimals` places: round(12.345, 2) → 12.35. */
export const round = (n: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
};

export const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
