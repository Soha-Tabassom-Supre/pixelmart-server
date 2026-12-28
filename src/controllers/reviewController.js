import {
  createReview,
  getProductReviews,
  updateReview,
  deleteReview,
  getAllReviews,
  updateReviewVisibility,
  getBuyerReviews,
} from "../services/reviewService.js";


export const createReviewController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { productId, rating, comment } = req.validatedBody;

    const result = await createReview(buyerId, productId, rating, comment);

    return res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};


export const getProductReviewsController = async (req, res, next) => {
  try {
    const { productId } = req.validatedParams;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const result = await getProductReviews(productId, page, limit);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateReviewController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { reviewId } = req.validatedParams;
    const updates = req.validatedBody;

    const result = await updateReview(buyerId, reviewId, updates);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteReviewController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { reviewId } = req.validatedParams;

    const result = await deleteReview(buyerId, reviewId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllReviewsController = async (req, res, next) => {
  try {
    const { page, limit, status } = req.validatedQuery;

    const result = await getAllReviews(page, limit, status);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateReviewVisibilityController = async (req, res, next) => {
  try {
    const { reviewId } = req.validatedParams;
    const { isHidden, moderationReason } = req.validatedBody;
    const adminId = req.user.id;

    const result = await updateReviewVisibility(
      reviewId,
      isHidden,
      moderationReason,
      adminId,
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getBuyerReviewsController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;

    const reviews = await getBuyerReviews(buyerId);

    return res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};
