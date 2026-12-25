import { getAllUsers } from "../services/adminUserService.js";
import {
  blockUser,
  unblockUser,
  updateUserRole
} from "../services/adminUserService.js";
export const getAllUsersController = async (req, res, next) => {
  try {
    const {
      search = "",
      role,
      accountStatus,
      page = 1,
      limit = 10,
    } = req.query;

    const result = await getAllUsers({
      search,
      role,
      accountStatus,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const blockUserController = async (req, res, next) => {
  try {
    const result = await blockUser(req.params.userId, req.user.id);

    res.status(200).json({
      success: true,
      message: "User blocked successfully.",
      user: result,
    });
  } catch (error) {
    next(error);
  }
};

export const unblockUserController = async (req, res, next) => {
  try {
    const result = await unblockUser(req.params.userId);

    res.status(200).json({
      success: true,
      message: "User unblocked successfully.",
      user: result,
    });
  } catch (error) {
    next(error);
  }
};


export const updateUserRoleController = async (req, res, next) => {
  try {
    const { role } = req.body;

    const result = await updateUserRole(req.params.userId, role, req.user.id);

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user: result,
    });
  } catch (error) {
    next(error);
  }
};

