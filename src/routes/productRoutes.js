import { Router } from "express";
import { z } from "zod";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";
import { uploadProductFiles } from "../middleware/upload.js";
import { requireProductFiles } from "../middleware/requireProductFiles.js";
import { validateFileSignatures } from "../middleware/validateFileSignatures.js";
import { validateBody, validateParams } from "../middleware/validateBody.js";
import { validateQuery } from "../middleware/validateQuery.js";

import { createProductSchema } from "../validators/productValidator.js";
import { productQuerySchema } from "../validators/productQueryValidator.js";
import { updateProductSchema } from "../validators/updateProductValidator.js";

import {
  createProductController,
  getApprovedProductsController,
  getPublicProductByIdController,
  getSellerProductsController,
  getSellerProductByIdController,
  updateSellerProductController,
  archiveSellerProductController,
} from "../controllers/productController.js";

const router = Router();

const productIdSchema = z
  .object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID."),
  })
  .strict();


router.get(
  "/",
  validateQuery(productQuerySchema),
  getApprovedProductsController,
);


router.get(
  "/:productId",
  validateParams(productIdSchema),
  getPublicProductByIdController,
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


router.get(
  "/my-products",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  getSellerProductsController,
);

router.get(
  "/my-products/:productId",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  validateParams(productIdSchema),
  getSellerProductByIdController,
);

router.patch(
  "/:productId",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  validateParams(productIdSchema),
  uploadProductFiles,
  validateFileSignatures,
  validateBody(updateProductSchema),
  updateSellerProductController,
);


router.patch(
  "/:productId/archive",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  validateParams(productIdSchema),
  archiveSellerProductController,
);

export default router;
