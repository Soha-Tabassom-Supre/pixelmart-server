import { getMyProfile, updateMyProfile } from "../services/userService.js";

export const getMyProfileController = async (req, res, next) => {
  try {
    const user = await getMyProfile(req.user.id);

    return res.status(200).json({
      message: "Profile retrieved successfully.",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfileController = async (req, res, next) => {
  try {
    const user = await updateMyProfile(req.user.id, req.validatedBody);

    return res.status(200).json({
      message: "Profile updated successfully.",
      user,
    });
  } catch (error) {
    next(error);
  }
};
