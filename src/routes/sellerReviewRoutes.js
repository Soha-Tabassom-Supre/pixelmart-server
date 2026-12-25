import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";
import { validateQuery } from "../middleware/validateQuery.js";

import { sellerReviewQuerySchema } from "../validators/sellerReviewValidator.js";
import { getSellerReviewsController } from "../controllers/sellerReviewController.js";

const router = Router();

router.use(requireJWT, authorizeRoles("seller"), requireActiveSeller);

router.get(
  "/",
  validateQuery(sellerReviewQuerySchema),
  getSellerReviewsController,
);

export default router;
