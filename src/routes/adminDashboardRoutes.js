import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import { getAdminDashboardController } from "../controllers/adminDashboardController.js";

const router = Router();

router.get(
  "/",
  requireJWT,
  authorizeRoles("admin"),
  getAdminDashboardController,
);

export default router;
