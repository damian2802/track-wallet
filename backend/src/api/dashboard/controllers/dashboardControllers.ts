// backend\src\api\dashboard\controllers\dashboardControllers.ts
import { Request, Response } from "express";
import * as service from "../services/dashboardServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";
import {
  CATEGORY_BREAKDOWN_TYPES,
  CategoryBreakdownType,
  GetCategoryBreakdownDto,
} from "@project/shared-types/dashboard";

const isValidDate = (s: unknown) => typeof s === "string" && !Number.isNaN(Date.parse(s));

export const getDashboardData = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const month = req.query.month;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (month !== undefined && !isValidDate(month)) {
    return res.status(400).json({ message: "Invalid month" });
  }

  try {
    const result = await service.getDashboardData(user_id, month as string | undefined);
    res.status(200).json(result);

  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    console.error(`getDashboardData: ${errorMessage(err)}`);
    return res.status(500).json({ message: "Failed to get dashboard data" });
  }
};

const isBreakdownType = (v: unknown): v is CategoryBreakdownType =>
  typeof v === "string" && (CATEGORY_BREAKDOWN_TYPES as readonly string[]).includes(v);

export const getCategoryBreakdown = async (req: Request, res: Response) => {
  const user_id = req.user?.id;
  const { type, month } = req.query;

  if (!user_id) {
    return res.status(400).json({ message: "Session error, retry again" });
  }
  if (type !== undefined && !isBreakdownType(type)) {
    return res.status(400).json({ message: "Type must be EXPENSE or INCOME" });
  }
  if (month !== undefined && !isValidDate(month)) {
    return res.status(400).json({ message: "Invalid month" });
  }

  const dto: GetCategoryBreakdownDto = {
    type: type === undefined ? "EXPENSE" : type,
    month: month === undefined ? undefined : (month as string),
  };

  try {
    const result = await service.getCategoryBreakdown(user_id, dto);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({ message: err.message });
    }

    console.error(`getCategoryBreakdown: ${errorMessage(err)}`);
    return res.status(500).json({ message: "Failed to get the category breakdown" });
  }
};
