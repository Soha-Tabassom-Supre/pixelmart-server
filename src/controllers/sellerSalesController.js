import {
  getSellerSales,
  getSellerEarnings,
} from "../services/sellerSalesService.js";

export const getSellerSalesController = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await getSellerSales(req.user.id, page, limit);

    res.status(200).json({
      success: true,
      message: "Seller sales retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSellerEarningsController = async (req, res, next) => {
  try {
    const result = await getSellerEarnings(req.user.id);

    res.status(200).json({
      success: true,
      message: "Seller earnings retrieved successfully.",
      earnings: result,
    });
  } catch (error) {
    next(error);
  }
};
