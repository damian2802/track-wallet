// backend\src\api\dashboard\controllers\dashboardControllers.ts
import { Request, Response } from "express";
import * as service from "../services/dashboardServices.js";
import { HttpError, errorMessage } from "../../../utils/httpError.js";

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
