import express, { Router } from "express";
import * as controller from "../controllers/savingAccountControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/", requireAuth, controller.getSavingAccounts);
router.post("/", requireAuth, controller.addSavingAccount);
router.put("/:id", requireAuth, controller.updateSavingAccount);
router.delete("/:id", requireAuth, controller.deleteSavingAccount);
router.get("/:id/valuations", requireAuth, controller.getValuations);
router.post("/:id/valuations", requireAuth, controller.addValuation);
router.delete("/:id/valuations/:valuationId", requireAuth, controller.deleteValuation);

export default router;
