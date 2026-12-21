export const requireActiveSeller = (req, res, next) => {
  if (req.user.sellerStatus !== "active") {
    return res.status(403).json({
      message: "Your seller account is not approved yet.",
    });
  }

  next();
};
