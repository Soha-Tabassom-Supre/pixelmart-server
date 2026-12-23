import { createProduct as createProductService } from "../services/productService.js";
import { getApprovedProducts } from "../services/productService.js";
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