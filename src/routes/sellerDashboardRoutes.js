import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";

import { getSellerDashboardController } from "../controllers/sellerDashboardController.js";

const router = Router();

router.get(
  "/",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  getSellerDashboardController,
);

export default router;
