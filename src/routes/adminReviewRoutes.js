import { Router } from "express";

import {
  getAllReviewsController,
  updateReviewVisibilityController,
} from "../controllers/reviewController.js";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateQuery } from "../middleware/validateQuery.js";
import { validateBody } from "../middleware/validateBody.js";

import {
  adminReviewQuerySchema,
  updateReviewVisibilitySchema,
} from "../validators/adminReviewValidator.js";

const router = Router();

router.use(requireJWT, authorizeRoles("admin"));


router.get("/", validateQuery(adminReviewQuerySchema), getAllReviewsController);

router.patch(
  "/:reviewId/visibility",
  validateBody(updateReviewVisibilitySchema),
  updateReviewVisibilityController,
);

export default router;
