// backend\src\api\categories\routes\categoryRoutes.ts
import express, { Router } from "express";
import * as controller from "../controllers/categoryControllers.js";
import requireAuth from "../../../middleware/authMiddleware.js";

const router: Router = express.Router();

router.get("/", requireAuth, controller.getCategories);
router.post("/", requireAuth, controller.addCategory);
router.put("/:id", requireAuth, controller.updateCategory);
router.delete("/:id", requireAuth, controller.deleteCategory);

export default router;
