import { getAdminDashboard } from "../services/adminDashboardService.js";

export const getAdminDashboardController = async (req, res, next) => {
  try {
    const dashboard = await getAdminDashboard();

    res.status(200).json({
      success: true,
      message: "Admin dashboard retrieved successfully.",
      dashboard,
    });
  } catch (error) {
    next(error);
  }
};
