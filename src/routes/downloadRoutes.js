import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateParams } from "../middleware/validateBody.js";

import { productIdSchema } from "../validators/downloadValidator.js";

import { downloadProductController } from "../controllers/downloadController.js";

const router = Router();

router.get(
  "/:productId",
  requireJWT,
  authorizeRoles("buyer"),
  validateParams(productIdSchema),
  downloadProductController,
);

export default router;
