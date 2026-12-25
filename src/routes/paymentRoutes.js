import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { initiatePaymentSchema } from "../validators/paymentValidator.js";

import {
  initiatePaymentController,
  paymentSuccessController,
  paymentFailController,
  paymentCancelController,
  paymentIpnController,
} from "../controllers/paymentController.js";

import { validateQuery } from "../middleware/validateBody.js";

import { adminPaymentQuerySchema } from "../validators/paymentValidator.js";

import { getAdminPaymentsController } from "../controllers/paymentController.js";

const router = Router();

router.post(
  "/initiate",
  requireJWT,
  authorizeRoles("buyer"),
  validateBody(initiatePaymentSchema),
  initiatePaymentController,
);

router.post("/success", paymentSuccessController);
router.post("/fail", paymentFailController);
router.post("/cancel", paymentCancelController);
router.post("/ipn", paymentIpnController);
router.get(
  "/admin",
  requireJWT,
  authorizeRoles("admin"),
  validateQuery(adminPaymentQuerySchema),
  getAdminPaymentsController,
);
export default router;
