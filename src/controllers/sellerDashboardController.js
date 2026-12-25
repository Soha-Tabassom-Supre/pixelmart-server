import { getSellerDashboard } from "../services/sellerDashboardService.js";

export const getSellerDashboardController = async (req, res, next) => {
  try {
    const sellerId = req.user.id;

    const dashboard = await getSellerDashboard(sellerId);

    res.status(200).json({
      success: true,
      message: "Seller dashboard retrieved successfully.",
      dashboard,
    });
  } catch (error) {
    next(error);
  }
};
