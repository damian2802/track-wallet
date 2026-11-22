// backend\src\api\dashboard\routes\dashboardRoutes.ts
import express, { Router } from "express";
import * as controller from "../controllers/dashboardControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/", requireAuth, controller.getDashboardData);
router.get("/categories", requireAuth, controller.getCategoryBreakdown);

export default router;
