export const requireProductFiles = (req, res, next) => {
  const files = req.files ?? {};

  const thumbnail = files.thumbnail?.[0];
  const previewImages = files.previewImages ?? [];
  const digitalFile = files.digitalFile?.[0];

  if (!thumbnail) {
    return res.status(400).json({
      message: "Product thumbnail is required.",
    });
  }

  if (previewImages.length === 0) {
    return res.status(400).json({
      message: "At least one preview image is required.",
    });
  }

  if (!digitalFile) {
    return res.status(400).json({
      message: "Digital product file is required.",
    });
  }

  next();
};
