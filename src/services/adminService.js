import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const getPendingSellerApplications = async () => {
  const usersCollection = getDB().collection("users");

  const applications = await usersCollection
    .find(
      { sellerStatus: "pending" },
      {
        projection: {
          name: 1,
          sellerApplication: 1,
          createdAt: 1,
        },
      },
    )
    .toArray();
  return applications;
};

export const approveSellerApplication = async (userId) => {
  const usersCollection = getDB().collection("users");

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await usersCollection.updateOne(
    {
      _id: new ObjectId(userId),
      role: "buyer",
      sellerStatus: "pending",
    },
    {
      $set: {
        role: "seller",
        sellerStatus: "active",
        "sellerApplication.status": "approved",
        "sellerApplication.reviewedAt": new Date(),
        "sellerApplication.rejectionReason": null,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "Seller application not found or already processed.",
    );
    error.statusCode = 409;
    throw error;
  }

  return {
    message: "Seller application approved successfully.",
  };
};

export const rejectSellerApplication = async (userId, rejectionReason) => {
  const usersCollection = getDB().collection("users");

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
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

  const result = await usersCollection.updateOne(
    {
      _id: new ObjectId(userId),
      role: "buyer",
      sellerStatus: "pending",
    },
    {
      $set: {
        sellerStatus: "rejected",
        "sellerApplication.status": "rejected",
        "sellerApplication.reviewedAt": new Date(),
        "sellerApplication.rejectionReason": rejectionReason.trim(),
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "Seller application not found or already processed.",
    );
    error.statusCode = 409;
    throw error;
  }

  return {
    message: "Seller application rejected successfully.",
  };
};