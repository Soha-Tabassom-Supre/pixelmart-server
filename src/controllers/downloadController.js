import { getProductDownloadUrl } from "../services/downloadService.js";

export const downloadProductController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { productId } = req.validatedParams;

    const result = await getProductDownloadUrl(buyerId, productId);

    return res.status(200).json({
      success: true,
      message: "Download link generated successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
