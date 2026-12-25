import { getSellerReviews } from "../services/sellerReviewService.js";

export const getSellerReviewsController = async (req, res, next) => {
  try {
    const { page, limit, productId, rating } = req.validatedQuery;

    const result = await getSellerReviews(
      req.user.id,
      page,
      limit,
      productId,
      rating,
    );

    return res.status(200).json({
      success: true,
      message: "Seller reviews retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
