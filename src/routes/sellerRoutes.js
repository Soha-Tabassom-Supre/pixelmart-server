import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { sellerApplicationSchema } from "../validators/sellerValidator.js";
import { createSellerController } from "../controllers/sellerController.js";

const router = Router();

router.post(
  "/apply",
  requireJWT,
  authorizeRoles("buyer"),
  validateBody(sellerApplicationSchema),
  createSellerController,
);

export default router;
