import { createSellerApplication } from "../services/sellerService.js";

export const createSellerController = async (req, res, next) => {
  try {
    const result = await createSellerApplication(
      req.validatedBody,
      req.user.id,
    );

    return res.status(201).json({
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
