import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { validateBody } from "../middleware/validateBody.js";

import { updateProfileSchema } from "../validators/userValidator.js";

import {
  getMyProfileController,
  updateMyProfileController,
} from "../controllers/userController.js";

const router = Router();

router.get("/me", requireJWT, getMyProfileController);

router.patch(
  "/me",
  requireJWT,
  validateBody(updateProfileSchema),
  updateMyProfileController,
);

export default router;
