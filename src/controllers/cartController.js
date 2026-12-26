import {
  addToCart,
  getCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
} from "../services/cartService.js";

export const getCartController = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await getCart(userId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const addToCartController = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId, quantity } = req.validatedBody;

    const result = await addToCart(userId, productId, quantity);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCartItemQuantityController = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId } = req.validatedParams;
    const { quantity } = req.validatedBody;

    const result = await updateCartItemQuantity(userId, productId, quantity);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const removeCartItemController = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId } = req.validatedParams;

    const result = await removeCartItem(userId, productId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const clearCartController = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await clearCart(userId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
