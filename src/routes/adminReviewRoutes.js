import { Router } from "express";
import { z } from "zod";

import {
  getAllReviewsController,
  updateReviewVisibilityController,
} from "../controllers/reviewController.js";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateQuery, validateParams } from "../middleware/validateBody.js";
import { validateBody } from "../middleware/validateBody.js";

import {
  adminReviewQuerySchema,
  updateReviewVisibilitySchema,
} from "../validators/adminReviewValidator.js";

const router = Router();

const reviewIdSchema = z
  .object({
    reviewId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid review ID."),
  })
  .strict();

router.use(requireJWT, authorizeRoles("admin"));

router.get("/", validateQuery(adminReviewQuerySchema), getAllReviewsController);

router.patch(
  "/:reviewId/visibility",
  validateParams(reviewIdSchema),
  validateBody(updateReviewVisibilitySchema),
  updateReviewVisibilityController,
);

export default router;
