import { Router } from "express";

import { getRecommendationsController } from "../controllers/aiController.js";
import { validateBody } from "../middleware/validateBody.js";
import { recommendationQuerySchema } from "../validators/aiValidator.js";

const router = Router();

router.post(
  "/recommendations",
  validateBody(recommendationQuerySchema),
  getRecommendationsController,
);

export default router;
