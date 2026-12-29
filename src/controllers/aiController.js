import { generateProductRecommendations } from "../services/recommendationService.js";

export const getRecommendationsController = async (req, res, next) => {
  try {
    const { query } = req.validatedBody;

    const recommendations = await generateProductRecommendations(query);

    return res.status(200).json({
      success: true,
      message: "Product recommendations generated successfully.",
      recommendations,
    });
  } catch (error) {
    next(error);
  }
};
