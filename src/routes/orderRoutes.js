import { Router } from "express";

import {
  createOrderController,
  getBuyerOrdersController,
  getBuyerOrderByIdController,
  getSellerOrdersController,
  getAllOrdersController,
} from "../controllers/orderController.js";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { requireActiveSeller } from "../middleware/requireActiveSeller.js";

import {
  orderIdSchema,
  orderQuerySchema,
} from "../validators/orderValidator.js";

import { validateParams, validateQuery } from "../middleware/validateBody.js";
const router = Router();

router.post("/", requireJWT, authorizeRoles("buyer"), createOrderController);

router.get(
  "/my-orders",
  requireJWT,
  authorizeRoles("buyer"),
  getBuyerOrdersController,
);

router.get(
  "/my-orders/:orderId",
  requireJWT,
  authorizeRoles("buyer"),
  validateParams(orderIdSchema),
  getBuyerOrderByIdController,
);

router.get(
  "/seller-orders",
  requireJWT,
  authorizeRoles("seller"),
  requireActiveSeller,
  getSellerOrdersController,
);

router.get(
  "/admin",
  requireJWT,
  authorizeRoles("admin"),
  validateQuery(orderQuerySchema),
  getAllOrdersController,
);

export default router;
