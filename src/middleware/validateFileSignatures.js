import { fileTypeFromBuffer } from "file-type";

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const allowedProductTypes = ["application/pdf", "application/zip"];

export const validateFileSignatures = async (req, res, next) => {
  try {
    const files = req.files ?? {};

    for (const [fieldName, uploadedFiles] of Object.entries(files)) {
      for (const file of uploadedFiles) {
        const detectedType = await fileTypeFromBuffer(file.buffer);

        if (!detectedType) {
          return res.status(400).json({
            message: `Cannot verify the file type of ${file.originalname}.`,
          });
        }

        const isImage =
          fieldName === "thumbnail" || fieldName === "previewImages";

        const allowedTypes = isImage ? allowedImageTypes : allowedProductTypes;

        if (!allowedTypes.includes(detectedType.mime)) {
          return res.status(400).json({
            message: `Unsupported file content: ${file.originalname}.`,
          });
        }

        file.detectedMimeType = detectedType.mime;
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};
