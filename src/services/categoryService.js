import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const createCategory = async (categoryData) => {
  const categoriesCollection = getDB().collection("categories");

  const normalizedName = categoryData.name.trim().replace(/\s+/g, " ");

  const nameKey = normalizedName.toLowerCase();

  const existingCategory = await categoriesCollection.findOne({
    nameKey,
  });

  if (existingCategory) {
    const error = new Error("Category already exists.");
    error.statusCode = 409;
    throw error;
  }

  const newCategory = {
    name: normalizedName,
    nameKey,
    slug: nameKey.replace(/\s+/g, "-"),
    description: categoryData.description,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  try {
    const result = await categoriesCollection.insertOne(newCategory);

    return {
      message: "Category created successfully.",
      categoryId: result.insertedId,
    };
  } catch (error) {
    if (error.code === 11000) {
      const conflictError = new Error("Category already exists.");
      conflictError.statusCode = 409;
      throw conflictError;
    }

    throw error;
  }
};

export const getActiveCategories = async () => {
  const categoriesCollection = getDB().collection("categories");

  const categories = await categoriesCollection
    .find({ isActive: true })
    .sort({ name: 1 })
    .toArray();

  return categories;
};

export const getCategoryById = async (categoryId) => {
  const categoriesCollection = getDB().collection("categories");

  if (!ObjectId.isValid(categoryId)) {
    const error = new Error("Invalid category ID.");
    error.statusCode = 400;
    throw error;
  }

  const category = await categoriesCollection.findOne({
    _id: new ObjectId(categoryId),
    isActive: true,
  });

  if (!category) {
    const error = new Error("Category not found.");
    error.statusCode = 404;
    throw error;
  }

  return category;
};

export const updateCategory = async (categoryId, updateData) => {
  const categoriesCollection = getDB().collection("categories");

  if (!ObjectId.isValid(categoryId)) {
    const error = new Error("Invalid category ID.");
    error.statusCode = 400;
    throw error;
  }

  const categoryObjectId = new ObjectId(categoryId);

  const category = await categoriesCollection.findOne({
    _id: categoryObjectId,
  });

  if (!category) {
    const error = new Error("Category not found.");
    error.statusCode = 404;
    throw error;
  }

  const updatedData = {};

  if (updateData.name !== undefined) {
    const normalizedName = updateData.name.trim().replace(/\s+/g, " ");

    const nameKey = normalizedName.toLowerCase();

    const existingCategory = await categoriesCollection.findOne({
      nameKey,
      _id: { $ne: categoryObjectId },
    });

    if (existingCategory) {
      const error = new Error("Category name already exists.");
      error.statusCode = 409;
      throw error;
    }

    updatedData.name = normalizedName;
    updatedData.nameKey = nameKey;
    updatedData.slug = nameKey.replace(/\s+/g, "-");
  }

  if (updateData.description !== undefined) {
    updatedData.description = updateData.description;
  }

  updatedData.updatedAt = new Date();

  try {
    const result = await categoriesCollection.updateOne(
      { _id: categoryObjectId },
      { $set: updatedData },
    );

    if (result.matchedCount === 0) {
      const error = new Error("Category not found.");
      error.statusCode = 404;
      throw error;
    }
  } catch (error) {
    if (error.code === 11000) {
      const conflictError = new Error("Category name already exists.");
      conflictError.statusCode = 409;
      throw conflictError;
    }

    throw error;
  }

  return {
    message: "Category updated successfully.",
  };
};

export const deactivateCategory = async (categoryId) => {
  const categoriesCollection = getDB().collection("categories");

  if (!ObjectId.isValid(categoryId)) {
    const error = new Error("Invalid category ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await categoriesCollection.updateOne(
    {
      _id: new ObjectId(categoryId),
      isActive: true,
    },
    {
      $set: {
        isActive: false,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error("Category not found or already inactive.");
    error.statusCode = 404;
    throw error;
  }

  return {
    message: "Category deactivated successfully.",
  };
};

export const reactivateCategory = async (categoryId) => {
  const categoriesCollection = getDB().collection("categories");

  if (!ObjectId.isValid(categoryId)) {
    const error = new Error("Invalid category ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await categoriesCollection.updateOne(
    {
      _id: new ObjectId(categoryId),
      isActive: false,
    },
    {
      $set: {
        isActive: true,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error("Category not found or already active.");
    error.statusCode = 404;
    throw error;
  }

  return {
    message: "Category reactivated successfully.",
  };
};

export const getAllCategories = async () => {
  const categoriesCollection = getDB().collection("categories");

  const categories = await categoriesCollection
    .find({})
    .sort({ name: 1 })
    .toArray();

  return categories;
};