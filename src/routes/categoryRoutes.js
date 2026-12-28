import { Router } from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import { createCategorySchema ,updateCategorySchema} from "../validators/categoryValidator.js";

import {
  createCategoryController,
  getActiveCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deactivateCategoryController,
  reactivateCategoryController,
} from "../controllers/categoryController.js";

import { getAllCategoriesController } from "../controllers/categoryController.js";
const router = Router();

router.get("/", getActiveCategoriesController);

router.get("/:categoryId", getCategoryByIdController);

router.post(
  "/",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(createCategorySchema),
  createCategoryController,
);

router.patch(
  "/:categoryId",
  requireJWT,
  authorizeRoles("admin"),
  validateBody(updateCategorySchema),
  updateCategoryController,
);

router.patch(
  "/:categoryId/deactivate",
  requireJWT,
  authorizeRoles("admin"),
  deactivateCategoryController,
);

router.patch(
  "/:categoryId/reactivate",
  requireJWT,
  authorizeRoles("admin"),
  reactivateCategoryController,
);

router.get(
  "/admin/all",
  requireJWT,
  authorizeRoles("admin"),
  getAllCategoriesController,
);

export default router;
