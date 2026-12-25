import { getDB } from "../config/database.js";
import { ObjectId } from "mongodb";
export const getPendingProducts = async () => {
  const productsCollection = getDB().collection("products");

  const products = await productsCollection
    .find({ status: "pending" })
    .toArray();

  return products;
};

export const approveProduct = async (productId, adminId) => {
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(adminId)) {
    const error = new Error("Invalid admin ID.");
    error.statusCode = 400;
    throw error;
  }
  
  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      status: "pending",
    },
    {
      $set: {
        status: "approved",
        reviewedAt: new Date(),
        reviewedBy: new ObjectId(adminId),
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "Product not found, already processed, or approval not permitted.",
    );
    error.statusCode = 409;
    throw error;
  }

  return {
    message: "Product approved successfully.",
  };
};

export const rejectProduct = async (productId, adminId, rejectionReason) => {
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  if (
    typeof rejectionReason !== "string" ||
    rejectionReason.trim().length < 10 ||
    rejectionReason.trim().length > 500
  ) {
    const error = new Error(
      "Rejection reason must be between 10 and 500 characters.",
    );
    error.statusCode = 400;
    throw error;
  }

  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      status: "pending",
    },
    {
      $set: {
        status: "rejected",
        rejectionReason: rejectionReason.trim(),
        reviewedAt: new Date(),
        reviewedBy: new ObjectId(adminId),
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "Product not found, already processed, or rejection not permitted.",
    );
    error.statusCode = 409;
    throw error;
  }

  return {
    message: "Product rejected successfully.",
  };
};

export const getAdminProducts = async ({
  page = 1,
  limit = 10,
  status = "all",
  search = "",
}) => {
  const productsCollection = getDB().collection("products");

  const filter = {};

  if (status !== "all") {
    filter.status = status;
  }

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    filter.name = {
      $regex: escapedSearch,
      $options: "i",
    };
  }

  const skip = (page - 1) * limit;

  const [products, totalProducts] = await Promise.all([
    productsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    productsCollection.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      currentPage: page,
      limit,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      hasNextPage: page * limit < totalProducts,
      hasPreviousPage: page > 1,
    },
  };
};