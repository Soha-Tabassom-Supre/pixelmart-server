import {
  initiatePayment,
  completePayment,
  updatePaymentStatus,
  getAdminPayments,
} from "../services/paymentService.js";

export const initiatePaymentController = async (req, res, next) => {
  try {
    const buyerId = req.user.id;
    const { orderId, customer } = req.validatedBody;

    const result = await initiatePayment(buyerId, orderId, customer);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const paymentSuccessController = async (req, res, next) => {
  try {
    const { val_id: valId } = req.body;

    if (!valId) {
      return res.status(400).json({
        success: false,
        message: "Payment validation ID is missing.",
      });
    }

    const result = await completePayment(valId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const paymentIpnController = async (req, res, next) => {
  try {
    const { status, val_id: valId } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "IPN transaction status is missing.",
      });
    }

    if (!["VALID", "VALIDATED"].includes(status)) {
      if (["FAILED", "CANCELLED"].includes(status)) {
        const tranId = req.body.tran_id;

        if (!tranId) {
          return res.status(400).json({
            success: false,
            message: "Transaction ID is missing.",
          });
        }

        const result = await updatePaymentStatus(
          tranId,
          status === "FAILED" ? "failed" : "cancelled",
        );

        return res.status(200).json({
          success: true,
          message: result.updated
            ? "Payment status recorded."
            : "Payment status was not changed.",
        });
      }

      return res.status(200).json({
        success: true,
        message: `IPN received with status: ${status}.`,
      });
    }

    if (!valId) {
      return res.status(400).json({
        success: false,
        message: "Payment validation ID is missing.",
      });
    }

    const result = await completePayment(valId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const paymentFailController = async (req, res, next) => {
  try {
    const { tran_id: tranId } = req.body;

    if (!tranId) {
      return res.status(400).json({
        success: false,
        message: "Transaction ID is missing.",
      });
    }

    const result = await updatePaymentStatus(tranId, "failed");

    return res.status(200).json({
      success: true,
      message: result.updated
        ? "Payment failure recorded."
        : "Payment was already processed or could not be updated.",
    });
  } catch (error) {
    next(error);
  }
};

export const paymentCancelController = async (req, res, next) => {
  try {
    const { tran_id: tranId } = req.body;

    if (!tranId) {
      return res.status(400).json({
        success: false,
        message: "Transaction ID is missing.",
      });
    }

    const result = await updatePaymentStatus(tranId, "cancelled");

    return res.status(200).json({
      success: true,
      message: result.updated
        ? "Payment cancellation recorded."
        : "Payment was already processed or could not be updated.",
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminPaymentsController = async (req, res, next) => {
  try {
    const { page, limit, status, search } = req.validatedQuery;

    const result = await getAdminPayments({
      page,
      limit,
      status,
      search,
    });

    return res.status(200).json({
      success: true,
      message: "Payments retrieved successfully.",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};