import multer from "multer";

export const errorHandler = (error, req, res, next) => {
  console.error(error);

  if (error instanceof multer.MulterError) {
    const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds the allowed size."
        : "Invalid file upload request.";

    return res.status(statusCode).json({ message });
  }

 
  const statusCode = error.statusCode || 500;

  return res.status(statusCode).json({
    message: statusCode === 500 ? "Internal server error." : error.message,
  });
};
