import {
  getPendingProducts,
  approveProduct,
  rejectProduct,
  getAdminProducts,
  setProductFeatured,
} from "../services/adminProductService.js";

export const getPendingProductsController = async (req, res, next) => {
  try {
    const result = await getPendingProducts();

    return res.status(200).json({
      products: result,
    });
  } catch (error) {
    next(error);
  }
};

export const approveProductController = async (req, res, next) => {
  try {
    const result = await approveProduct(req.params.productId, req.user.id);

    return res.status(200).json({
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const rejectProductController = async (req, res, next) => {
  try {
    const result = await rejectProduct(
      req.params.productId,
      req.user.id,
      req.validatedBody.rejectionReason,
    );

    return res.status(200).json({
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminProductsController = async (req, res, next) => {
  try {
    const { page, limit, status, search } = req.validatedQuery;

    const result = await getAdminProducts({
      page,
      limit,
      status,
      search,
    });

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const setProductFeaturedController = async (req, res, next) => {
  try {
    const result = await setProductFeatured(
      req.params.productId,
      req.validatedBody.isFeatured,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};