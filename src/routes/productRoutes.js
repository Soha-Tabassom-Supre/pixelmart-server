import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";
import { uploadProductFiles } from "../middleware/upload.js";
import { requireProductFiles } from "../middleware/requireProductFiles.js";
import { validateFileSignatures } from "../middleware/validateFileSignatures.js";
import { validateBody } from "../middleware/validateBody.js";

import { createProductSchema } from "../validators/productValidator.js";
import { createProductController } from "../controllers/productController.js";

const router = Router();

router.post(
  "/",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  uploadProductFiles,
  requireProductFiles,
  validateFileSignatures,
  validateBody(createProductSchema),
  createProductController,
);

export default router;
