import { getPendingSellerApplications } from "../services/adminService.js";
import { approveSellerApplication } from "../services/adminService.js";
import { rejectSellerApplication } from "../services/adminService.js";

export const getPendingSellerApplicationsController = async (req, res, next) => {
  try {
    const result = await getPendingSellerApplications();

   return res.status(200).json({
     applications: result,
   });
  } catch (error) {
    next(error);
  }
};


export const approveSellerApplicationController = async (req, res, next) => {
  try {
   const result = await approveSellerApplication(req.params.userId);

    return res.status(201).json({
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const rejectSellerApplicationController = async (req, res, next) => {
  try {
   const result = await rejectSellerApplication(
     req.params.userId,
     req.validatedBody.rejectionReason,
   );

    return res.status(201).json({
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
