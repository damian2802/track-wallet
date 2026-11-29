// backend\src\api\dashboard\controllers\dashboardControllers.ts
import { Request, Response } from "express";
import * as service from "../services/dashboardServices.js";
import { sendError } from "../../../utils/httpError.js";
import { parse } from "../../../utils/validation.js";
import { categoryBreakdownQuerySchema, dashboardQuerySchema } from "../schemas/dashboardSchemas.js";

export const getDashboardData = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const { month } = parse(dashboardQuerySchema, req.query);
    const result = await service.getDashboardData(userId, month);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getDashboardData", "Failed to get dashboard data");
  }
};

export const getCategoryBreakdown = async (req: Request, res: Response) => {
  const userId = req.user.id;

  try {
    const dto = parse(categoryBreakdownQuerySchema, req.query);
    const result = await service.getCategoryBreakdown(userId, dto);
    res.status(200).json(result);
  } catch (err) {
    return sendError(res, err, "getCategoryBreakdown", "Failed to get the category breakdown");
  }
};
