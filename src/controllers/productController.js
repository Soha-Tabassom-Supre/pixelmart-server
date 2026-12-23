import { createProduct as createProductService } from "../services/productService.js";
import { getApprovedProducts } from "../services/productService.js";
import { updateSellerProduct } from "../services/productService.js";
export const createProductController = async (req, res, next) => {
  try {
    const product = await createProductService(
      req.validatedBody,
      req.user.id,
      req.files,
    );

    return res.status(201).json({
      message: "Product submitted for admin approval.",
      product,
    });
  } catch (error) {
    next(error);
  }
};

export const getApprovedProductsController = async (req, res, next) => {
  try {
    const { search, categoryId, minPrice, maxPrice, sortBy, page, limit } =
      req.validatedQuery;

    const result = await getApprovedProducts(
      search,
      categoryId,
      minPrice,
      maxPrice,
      sortBy,
      page,
      limit,
    );

    return res.status(200).json({
      message: "Products retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

import { getSellerProducts } from "../services/productService.js";

export const getSellerProductsController = async (req, res, next) => {
  try {
    const products = await getSellerProducts(req.user.id);

    return res.status(200).json({
      message: "Seller products retrieved successfully.",
      products,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSellerProductController = async (req, res, next) => {
  try {
    const result = await updateSellerProduct(
      req.params.productId,
      req.user.id,
      req.validatedBody,
      req.files,
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};