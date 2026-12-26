import {
  getFeaturedProducts,
  getTrendingProducts,
  getFeaturedCreators,
  getGenuineCustomerReviews,
} from "../services/homeService.js";

export const getFeaturedProductsController = async (req, res, next) => {
  try {
    const products = await getFeaturedProducts();

    return res.status(200).json({
      success: true,
      message: "Featured products retrieved successfully.",
      totalProducts: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

export const getTrendingProductsController = async (req, res, next) => {
  try {
    const products = await getTrendingProducts();

    return res.status(200).json({
      success: true,
      message: "Trending products retrieved successfully.",
      totalProducts: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedCreatorsController = async (req, res, next) => {
  try {
    const creators = await getFeaturedCreators();

    return res.status(200).json({
      success: true,
      message: "Featured creators retrieved successfully.",
      totalCreators: creators.length,
      creators,
    });
  } catch (error) {
    next(error);
  }
};

export const getGenuineCustomerReviewsController = async (req, res, next) => {
  try {
    const reviews = await getGenuineCustomerReviews();

    return res.status(200).json({
      success: true,
      message: "Customer reviews retrieved successfully.",
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

