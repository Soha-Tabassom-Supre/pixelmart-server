import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";
import { validateQuery } from "../middleware/validateBody.js";

import { sellerSalesQuerySchema } from "../validators/sellerSalesValidator.js";

import {
  getSellerSalesController,
  getSellerEarningsController,
} from "../controllers/sellerSalesController.js";

const router = Router();

router.use(requireJWT, authorizeRoles("seller"), requireActiveSeller);

router.get(
  "/sales",
  validateQuery(sellerSalesQuerySchema),
  getSellerSalesController,
);

router.get("/earnings", getSellerEarningsController);

export default router;
