// backend\src\utils\validation.ts
// `parse` plus the small zod building blocks the module schemas (src/api/<module>/schemas) share.
import { z } from "zod";
import { HttpError } from "./httpError.js";

// Validates `data` against `schema` and returns the cleaned, typed value. On invalid input it
// throws a 400 HttpError with the first issue's message, so call it inside the controller's try.
// A missing body or query is treated as {}.
export const parse = <S extends z.ZodType>(schema: S, data: unknown): z.output<S> => {
  const result = schema.safeParse(data ?? {});
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
};

export const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0;

// True when n has at most `decimals` decimal places (tolerates float noise like 25.501 * 1000).
export const hasMaxDecimals = (n: number, decimals: number) => {
  const scaled = n * 10 ** decimals;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

// A check for n in [min, max] with at most `decimals` decimal places.
export const inRange = (min: number, max: number, decimals?: number) => (n: number) =>
  n >= min && n <= max && (decimals === undefined || hasMaxDecimals(n, decimals));

// A JSON number (not NaN or Infinity) passing `check`.
export const number = (message: string, check: (n: number) => boolean = () => true) =>
  z.number(message).refine(check, message);

// A number, or a non-blank string holding one (query strings, BIGINT ids sent as strings).
// Anything else (booleans, null, arrays...) becomes NaN and fails.
const toNumber = (v: unknown): number =>
  typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;

// Like `number`, but a numeric string is accepted too.
export const numeric = (message: string, check: (n: number) => boolean = () => true) =>
  z.preprocess(toNumber, number(message, check));

// A positive whole id, as a number or a numeric string (route params, query strings).
export const id = (message: string) => numeric(message, isPositiveInt);

// A trimmed string of 1 to `max` characters.
export const trimmedName = (typeMessage: string, lengthMessage: string, max: number) =>
  z.string(typeMessage).trim().min(1, lengthMessage).max(max, lengthMessage);

// A real calendar day written as YYYY-MM-DD.
const isDay = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};
export const day = (message: string) => z.string(message).refine(isDay, message);

// Any date string Date.parse understands.
export const dateString = (message: string) =>
  z.string(message).refine((s) => !Number.isNaN(Date.parse(s)), message);

// "true" / "false" from a query string, as a boolean.
export const queryBoolean = (message: string) =>
  z.enum(["true", "false"], message).transform((v) => v === "true");

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// The page size of a cursor-paginated list: 20 when left out, capped at 100.
export const pageLimit = () =>
  id("Invalid limit")
    .optional()
    .transform((n) => Math.min(n ?? DEFAULT_LIMIT, MAX_LIMIT));

// For "both or neither" refinements, such as the two fields of a cursor.
export const sentTogether = (a: unknown, b: unknown) => (a === undefined) === (b === undefined);

// For "Nothing to update" refinements: true when at least one field was sent.
export const hasAnyField = (body: object) => Object.values(body).some((v) => v !== undefined);
