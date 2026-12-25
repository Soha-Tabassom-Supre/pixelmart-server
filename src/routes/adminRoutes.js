import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { rejectionReasonSchema } from "../validators/adminValidator.js";

import {
  getPendingSellerApplicationsController,
  approveSellerApplicationController,
  rejectSellerApplicationController,
} from "../controllers/adminController.js";

import { getAllUsersController   ,blockUserController,
  unblockUserController,updateUserRoleController} from "../controllers/adminUserController.js";

const router = Router();


router.get(
  "/seller-applications/pending",
  requireJWT,
  authorizeRoles("admin"),
  getPendingSellerApplicationsController,
);

router.patch(
  "/seller-applications/:userId/approve",
  requireJWT,
  authorizeRoles("admin"),
  approveSellerApplicationController,
);


router.patch(
  "/seller-applications/:userId/reject",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(rejectionReasonSchema),
  rejectSellerApplicationController,
);

router.get(
  "/users",
  requireJWT,
  authorizeRoles("admin"),
  getAllUsersController,
);

router.patch(
  "/users/:userId/block",
  requireJWT,
  authorizeRoles("admin"),
  blockUserController,
);

router.patch(
  "/users/:userId/unblock",
  requireJWT,
  authorizeRoles("admin"),
  unblockUserController,
);

router.patch(
  "/users/:userId/role",
  requireJWT,
  authorizeRoles("admin"),
  updateUserRoleController,
);
export default router;
