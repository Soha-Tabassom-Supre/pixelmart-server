import { Router } from "express";
import { z } from "zod";

import {
  createReviewController,
  getProductReviewsController,
  updateReviewController,
  deleteReviewController,
  getBuyerReviewsController,
} from "../controllers/reviewController.js";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";

import { validateBody, validateParams } from "../middleware/validateBody.js";

import {
  createReviewSchema,
  updateReviewSchema,
} from "../validators/reviewValidator.js";

const router = Router();

const productIdSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID."),
  })
  .strict();

const reviewIdSchema = z
  .object({
    reviewId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid review ID."),
  })
  .strict();

router.get(
  "/product/:productId",
  validateParams(productIdSchema),
  getProductReviewsController,
);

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
  validateParams(reviewIdSchema),
  validateBody(updateReviewSchema),
  updateReviewController,
);

router.delete(
  "/:reviewId",
  requireJWT,
  authorizeRoles("buyer"),
  validateParams(reviewIdSchema),
  deleteReviewController,
);

router.get(
  "/my-reviews",
  requireJWT,
  authorizeRoles("buyer"),
  getBuyerReviewsController,
);
export default router;
