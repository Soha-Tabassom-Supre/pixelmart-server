import express from "express";

import { requireJWT } from "../middleware/requireJWT.js";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { validateBody } from "../middleware/validateBody.js";

import {
  addToCartController,
  getCartController,
  updateCartItemQuantityController,
  removeCartItemController,
  clearCartController,
} from "../controllers/cartController.js";

import {
  addToCartSchema,
  updateCartItemQuantitySchema,
  cartProductIdSchema,
} from "../validators/cartValidator.js";

const router = express.Router();

router.use(requireJWT, authorizeRoles("buyer"));

router.get("/", getCartController);

router.post("/", validateBody(addToCartSchema), addToCartController);

router.patch(
  "/items/:productId",
  validateBody(updateCartItemQuantitySchema),
  updateCartItemQuantityController,
);

router.delete(
  "/items/:productId",
  validateBody(cartProductIdSchema),
  removeCartItemController,
);


router.delete("/", clearCartController);

export default router;
