import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import { getBuyerDashboardController } from "../controllers/buyerDashboardController.js";

const router = Router();

router.get(
  "/",
  requireJWT,
  authorizeRoles("buyer"),
  getBuyerDashboardController,
);

export default router;
