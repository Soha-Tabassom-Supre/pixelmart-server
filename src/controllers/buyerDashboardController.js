import { getBuyerDashboard } from "../services/buyerDashboardService.js";

export const getBuyerDashboardController = async (req, res, next) => {
  try {
    const dashboard = await getBuyerDashboard(req.user.id);

    res.status(200).json({
      success: true,
      message: "Buyer dashboard retrieved successfully.",
      dashboard,
    });
  } catch (error) {
    next(error);
  }
};
