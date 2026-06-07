import express, { Router } from "express";
import * as controller from "../controllers/transactionControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get(
  "/income", requireAuth, controller.getIncomeByUser
);

router.post(
  "/income", requireAuth, controller.addMontlyIncome
);

router.delete(
  "/income/:id", requireAuth, controller.deleteMontlyIncomeById
);

export default router;