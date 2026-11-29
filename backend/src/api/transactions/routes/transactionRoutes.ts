// backend\src\api\transactions\routes\transactionRoutes.ts
import express, { Router } from "express";
import * as controller from "../controllers/transactionControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/data", requireAuth, controller.getTransactions);
router.post("/data", requireAuth, controller.addTransaction);
router.put("/data/:id", requireAuth, controller.updateTransaction);
router.delete("/data/:id", requireAuth, controller.deleteTransaction);


export default router;