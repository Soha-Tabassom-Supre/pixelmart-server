import { getDB } from "../config/database.js";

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

  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      status: "pending",
      sellerId: { $ne: new ObjectId(adminId) },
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
      sellerId: { $ne: new ObjectId(adminId) },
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