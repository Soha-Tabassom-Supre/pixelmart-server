import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { rejectionReasonSchema } from "../validators/adminValidator.js";

import {
  getPendingSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
} from "../controllers/adminController.js";

const router = Router();


router.get(
  "/seller-applications/pending",
  requireJWT,
  authorizeRoles("admin"),
  getPendingSellerApplicationsController,
);

router.patch(
  "/seller-applications/:userId/approve",
  requireJWT,
  authorizeRoles("admin"),
  approveSellerApplicationController,
);


router.patch(
  "/seller-applications/:userId/reject",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(rejectionReasonSchema),
  rejectSellerApplicationController,
);

export default router;
