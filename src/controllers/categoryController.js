import {
  createCategory,
  getActiveCategories,
  getCategoryById,
  updateCategory,
  deactivateCategory,
  reactivateCategory,
  getAllCategories,
} from "../services/categoryService.js";


export const createCategoryController = async (req, res, next) => {
  try {
    const result = await createCategory(req.validatedBody);

    return res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const getActiveCategoriesController = async (req, res, next) => {
  try {
    const result = await getActiveCategories();

    return res.status(200).json({
      categories: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoryByIdController = async (req, res, next) => {
  try {
    const result = await getCategoryById(req.params.categoryId);

    return res.status(200).json({
      category: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCategoryController = async (req, res, next) => {
  try {
    const result = await updateCategory(
      req.params.categoryId,
      req.validatedBody,
    );

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const deactivateCategoryController = async (req, res, next) => {
  try {
    const result = await deactivateCategory(req.params.categoryId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const reactivateCategoryController = async (req, res, next) => {
  try {
    const result = await reactivateCategory(req.params.categoryId);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getAllCategoriesController = async (req, res, next) => {
  try {
    const result = await getAllCategories();

    return res.status(200).json({
      success: true,
      categories: result,
    });
  } catch (error) {
    next(error);
  }
};
