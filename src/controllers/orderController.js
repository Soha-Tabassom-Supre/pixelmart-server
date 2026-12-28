import {
  createOrder,
  createBuyNowOrder,
  getBuyerOrders,
  getBuyerOrderById,
  getSellerOrders,
  getAllOrders,
  getAdminOrderById,
} from "../services/orderService.js";

export const createOrderController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { productId } = req.validatedBody;

    const result = productId
      ? await createBuyNowOrder(buyerId, productId)
      : await createOrder(buyerId);

    return res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getBuyerOrdersController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;

    const orders = await getBuyerOrders(buyerId);

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

export const getBuyerOrderByIdController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
  const { orderId } = req.validatedParams;
    const order = await getBuyerOrderById(buyerId, orderId);

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

export const getSellerOrdersController = async (req, res, next) => {
  try {
    const sellerId = req.user.id;

    const orders = await getSellerOrders(sellerId);

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllOrdersController = async (req, res, next) => {
  try {
    const { page, limit, orderStatus, paymentStatus } = req.validatedQuery;

    const result = await getAllOrders(page, limit, orderStatus, paymentStatus);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminOrderByIdController = async (req, res, next) => {
  try {
    const { orderId } = req.validatedParams;

    const order = await getAdminOrderById(orderId);

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};
