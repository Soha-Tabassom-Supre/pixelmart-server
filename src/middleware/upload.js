import multer from "multer";

const storage = multer.memoryStorage();

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
const allowedProductTypes = [
  "application/zip",
  "application/x-zip-compressed",
  "application/pdf",
];
export const uploadProductFiles = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 7,
  },
  fileFilter: (req, file, cb) => {
    const isImage =
      file.fieldname === "thumbnail" || file.fieldname === "previewImages";

    const allowedTypes = isImage ? allowedImageTypes : allowedProductTypes;

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error(`Unsupported file type: ${file.mimetype}`);

      error.statusCode = 400;

      return cb(error);
    }

    cb(null, true);
  },
}).fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "previewImages", maxCount: 5 },
  { name: "digitalFile", maxCount: 1 },
]);
