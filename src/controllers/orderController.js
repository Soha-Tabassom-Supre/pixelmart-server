import {
  createOrder,
  getBuyerOrders,
  getBuyerOrderById,
  getSellerOrders,
  getAllOrders,
} from "../services/orderService.js";

export const createOrderController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;

    const result = await createOrder(buyerId);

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
    const { orderId } = req.params;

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
    const { page, limit } = req.validatedQuery;

    const result = await getAllOrders(page, limit);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
