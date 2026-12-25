import { getDB } from "../config/database.js";
import { ObjectId } from "mongodb";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAllUsers = async ({
  search = "",
  role,
  accountStatus,
  page = 1,
  limit = 10,
}) => {
  const db = getDB();
  const usersCollection = db.collection("users");

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));

  if (role && !["buyer", "seller", "admin"].includes(role)) {
    const error = new Error("Invalid user role.");
    error.statusCode = 400;
    throw error;
  }

  if (accountStatus && !["active", "blocked"].includes(accountStatus)) {
    const error = new Error("Invalid account status.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (search.trim()) {
    const searchRegex = new RegExp(escapeRegex(search.trim()), "i");

    filter.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  if (role) filter.role = role;
  if (accountStatus) filter.accountStatus = accountStatus;

  const skip = (currentPage - 1) * pageSize;

  const [users, totalUsers] = await Promise.all([
    usersCollection
      .find(filter)
      .project({
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        accountStatus: 1,
        sellerStatus: 1,
        createdAt: 1,
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .toArray(),

    usersCollection.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalUsers / pageSize);

  return {
    users,
    pagination: {
      currentPage,
      limit: pageSize,
      totalUsers,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
};

export const blockUser = async (userId, adminId) => {
  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  if (userId === adminId) {
    const error = new Error("You cannot block your own account.");
    error.statusCode = 400;
    throw error;
  }

  const db = getDB();
  const usersCollection = db.collection("users");
  const targetUserId = new ObjectId(userId);

  const targetUser = await usersCollection.findOne({
    _id: targetUserId,
  });

  if (!targetUser) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  if (targetUser.role === "admin" && targetUser.accountStatus !== "blocked") {
    const activeAdminCount = await usersCollection.countDocuments({
      role: "admin",
      accountStatus: "active",
    });

    if (activeAdminCount <= 1) {
      const error = new Error("Cannot block the last active admin.");
      error.statusCode = 403;
      throw error;
    }
  }

  await usersCollection.updateOne(
    { _id: targetUserId },
    {
      $set: {
        accountStatus: "blocked",
        updatedAt: new Date(),
      },
    },
  );

  return { userId, accountStatus: "blocked" };
};

export const unblockUser = async (userId) => {
  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const db = getDB();

  const result = await db.collection("users").updateOne(
    { _id: new ObjectId(userId) },
    {
      $set: {
        accountStatus: "active",
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  return { userId, accountStatus: "active" };
};


export const updateUserRole = async (userId, newRole, adminId) => {
  const allowedRoles = ["buyer", "seller", "admin"];

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!allowedRoles.includes(newRole)) {
    const error = new Error("Invalid role.");
    error.statusCode = 400;
    throw error;
  }

  if (userId === adminId) {
    const error = new Error("You cannot change your own role.");
    error.statusCode = 403;
    throw error;
  }

  const db = getDB();
  const usersCollection = db.collection("users");
  const targetUserId = new ObjectId(userId);

  const targetUser = await usersCollection.findOne({
    _id: targetUserId,
  });

  if (!targetUser) {
    const error = new Error("User not found.");
    error.statusCode = 404;
    throw error;
  }

  if (targetUser.role === newRole) {
    const error = new Error("User already has this role.");
    error.statusCode = 400;
    throw error;
  }

 
  if (newRole === "seller" && targetUser.sellerStatus !== "active") {
    const error = new Error(
      "Only users with approved seller status can become sellers.",
    );
    error.statusCode = 400;
    throw error;
  }

 
  if (
    targetUser.role === "admin" &&
    newRole !== "admin" &&
    targetUser.accountStatus === "active"
  ) {
    const activeAdminCount = await usersCollection.countDocuments({
      role: "admin",
      accountStatus: "active",
    });

    if (activeAdminCount <= 1) {
      const error = new Error(
        "Cannot change the role of the last active admin.",
      );
      error.statusCode = 403;
      throw error;
    }
  }

  await usersCollection.updateOne(
    { _id: targetUserId },
    {
      $set: {
        role: newRole,
        updatedAt: new Date(),
      },
    },
  );

  return {
    userId,
    previousRole: targetUser.role,
    role: newRole,
  };
};
