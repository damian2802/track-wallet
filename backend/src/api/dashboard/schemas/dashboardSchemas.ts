// backend\src\api\dashboard\schemas\dashboardSchemas.ts
import { z } from "zod";
import { CATEGORY_BREAKDOWN_TYPES } from "@project/shared-types/dashboard";
import { dateString } from "../../../utils/validation.js";

const month = dateString("Invalid month").optional();

export const dashboardQuerySchema = z.object({ month });

export const categoryBreakdownQuerySchema = z.object({
  type: z.enum(CATEGORY_BREAKDOWN_TYPES, "Type must be EXPENSE or INCOME").default("EXPENSE"),
  month,
});
