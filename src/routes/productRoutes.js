import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";
import { uploadProductFiles } from "../middleware/upload.js";
import { requireProductFiles } from "../middleware/requireProductFiles.js";
import { validateFileSignatures } from "../middleware/validateFileSignatures.js";
import { validateBody } from "../middleware/validateBody.js";
import { validateQuery } from "../middleware/validateQuery.js";

import { createProductSchema } from "../validators/productValidator.js";
import { productQuerySchema } from "../validators/productQueryValidator.js";

import {
  createProductController,
  getApprovedProductsController,
} from "../controllers/productController.js";

const router = Router();

router.get(
  "/",
  validateQuery(productQuerySchema),
  getApprovedProductsController,
);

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
