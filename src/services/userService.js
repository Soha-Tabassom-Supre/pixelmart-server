import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const getMyProfile = async (userId) => {
  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const user = await getDB()
    .collection("users")
    .findOne(
      { _id: new ObjectId(userId) },
      {
        projection: {
          name: 1,
          email: 1,
          emailVerified: 1,
          role: 1,
          accountStatus: 1,
          sellerStatus: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    );

  if (!user) {
    const error = new Error("User profile not found.");
    error.statusCode = 404;
    throw error;
  }

  return user;
};

export const updateMyProfile = async (userId, profileData) => {
  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await getDB()
    .collection("users")
    .updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          name: profileData.name,
          updatedAt: new Date(),
        },
      },
    );

  if (result.matchedCount === 0) {
    const error = new Error("User profile not found.");
    error.statusCode = 404;
    throw error;
  }

  return getMyProfile(userId);
};
