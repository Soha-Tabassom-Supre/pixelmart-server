import { Router } from "express";

import {
  createReviewController,
  getProductReviewsController,
  updateReviewController,
  deleteReviewController,
} from "../controllers/reviewController.js";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import {
  createReviewSchema,
  updateReviewSchema,
} from "../validators/reviewValidator.js";

const router = Router();

router.get("/product/:productId", getProductReviewsController);

router.post(
  "/",
  requireJWT,
  authorizeRoles("buyer"),
  validateBody(createReviewSchema),
  createReviewController,
);

router.patch(
  "/:reviewId",
  requireJWT,
  authorizeRoles("buyer"),
  validateBody(updateReviewSchema),
  updateReviewController,
);

router.delete(
  "/:reviewId",
  requireJWT,
  authorizeRoles("buyer"),
  deleteReviewController,
);

export default router;
