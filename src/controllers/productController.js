import { createProduct as createProductService } from "../services/productService.js";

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
