// backend\src\api\vehicles\routes\vehicleRoutes.ts
import express, { Router } from "express";
import * as controller from "../controllers/vehicleControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/", requireAuth, controller.getVehicles);
router.post("/", requireAuth, controller.addVehicle);
// Before "/:id" routes so "fuel-stats" isn't read as an id.
router.get("/fuel-stats", requireAuth, controller.getAllFuelStats);
router.put("/:id", requireAuth, controller.updateVehicle);
router.delete("/:id", requireAuth, controller.deleteVehicle);
router.get("/:id/fuel-stats", requireAuth, controller.getFuelStats);
router.get("/:id/fuel-logs", requireAuth, controller.getFuelLogs);
router.get("/:id/maintenance-logs", requireAuth, controller.getMaintenanceLogs);

export default router;
