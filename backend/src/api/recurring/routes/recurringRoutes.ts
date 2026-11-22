import express, { Router } from "express";
import * as controller from "../controllers/recurringControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/", requireAuth, controller.getRecurring);
// Before "/:id" routes so "upcoming" isn't read as an id.
router.get("/upcoming", requireAuth, controller.getUpcomingRecurring);
router.post("/", requireAuth, controller.addRecurring);
router.put("/:id", requireAuth, controller.updateRecurring);
router.delete("/:id", requireAuth, controller.deleteRecurring);

export default router;
