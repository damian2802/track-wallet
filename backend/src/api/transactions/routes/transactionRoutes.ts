// backend\src\api\transactions\routes\transactionRoutes.ts
import express, { Router } from "express";
import * as controller from "../controllers/transactionControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/data", requireAuth, controller.getUserTransactions);
router.post("/data", requireAuth, controller.addUserTransactions);
router.put("/data/:id", requireAuth, controller.updateUserTransactions);
router.delete("/data/:id", requireAuth, controller.deleteUserTransactions);

router.get("/categories", requireAuth, controller.getUserCategories);

router.get("/dashboard", requireAuth, controller.getDashboardData);


export default router;