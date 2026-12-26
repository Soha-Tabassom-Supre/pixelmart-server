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
import { getAdminProductsController } from "../controllers/adminProductController.js";
import { validateQuery } from "../middleware/validateQuery.js";
import { adminProductQuerySchema } from "../validators/adminProductValidator.js";
import { setProductFeaturedController } from "../controllers/adminProductController.js";
import { featuredProductSchema } from "../validators/adminProductValidator.js";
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

router.get(
  "/",
  requireJWT,
  authorizeRoles("admin"),
  validateQuery(adminProductQuerySchema),
  getAdminProductsController,
);

router.patch(
  "/:productId/featured",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(featuredProductSchema),
  setProductFeaturedController,
);

export default router;
