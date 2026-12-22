import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const createSellerApplication = async (applicationData, userId) => {
  const usersCollection = getDB().collection("users");

  const result = await usersCollection.updateOne(
    {
      _id: new ObjectId(userId),
      sellerStatus: { $in: ["not_applied", "rejected"] },
      role: "buyer",
      accountStatus: "active",
    },
    {
      $set: {
        sellerStatus: "pending",
        sellerApplication: {
          ...applicationData,
          status: "pending",
          appliedAt: new Date(),
          reviewedAt: null,
          rejectionReason: null,
        },
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "You cannot submit a seller application at this time.",
    );
    error.statusCode = 409;
    throw error;
  }

  return {
    message: "Seller application submitted successfully.",
  };
};
