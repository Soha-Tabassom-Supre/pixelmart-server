import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { productRejectionSchema } from "../validators/adminProductValidator.js";

import {
  getPendingProductsController,
  approveProductController,
  rejectProductController,
} from "../controllers/adminProductController.js";

const router = Router();

router.get(
  "/pending",
  requireJWT,
  authorizeRoles("admin"),
  getPendingProductsController,
);


router.patch(
  "/:productId/approve",
  requireJWT,
  authorizeRoles("admin"),
  approveProductController,
);


router.patch(
  "/:productId/reject",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(productRejectionSchema),
  rejectProductController,
);

export default router;
