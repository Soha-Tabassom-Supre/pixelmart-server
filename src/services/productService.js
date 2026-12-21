import { ObjectId } from "mongodb";
import { randomUUID } from "crypto";
import { getDB } from "../config/database.js";

import { uploadFile, deleteFiles, getPublicFileUrl } from "./storageService.js";

const PUBLIC_BUCKET = "pixelmart-public-assets";
const PRIVATE_BUCKET = "pixelmart-private-products";

const getFileExtension = (mimeType) => {
  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
    "application/zip": "zip",
  };

  const extension = extensions[mimeType];

  if (!extension) {
    const error = new Error("Unsupported file type.");
    error.statusCode = 400;
    throw error;
  }

  return extension;
};


const generateStorageFileName = (prefix, mimeType) => {
  return `${prefix}-${randomUUID()}.${getFileExtension(mimeType)}`;
};

export const createProduct = async (productData, sellerId, files) => {
  const db = getDB();

  const categoriesCollection = db.collection("categories");
  const productsCollection = db.collection("products");

  
  const categoryId = new ObjectId(productData.categoryId);

  const category = await categoriesCollection.findOne({
    _id: categoryId,
    status: "active",
  });

  if (!category) {
    const error = new Error("Invalid or inactive category.");
    error.statusCode = 400;
    throw error;
  }

  
  const productId = new ObjectId();
  const productFolder = `products/${productId}`;

 
  const uploadedPublicFiles = [];
  const uploadedPrivateFiles = [];

  try {
  
    const thumbnailFile = files.thumbnail[0];

    const thumbnailPath = `${productFolder}/${generateStorageFileName(
      "thumbnail",
      thumbnailFile.detectedMimeType,
    )}`;

    const savedThumbnailPath = await uploadFile(
      PUBLIC_BUCKET,
      thumbnailPath,
      thumbnailFile,
    );

    uploadedPublicFiles.push(savedThumbnailPath);

    const thumbnail = {
      path: savedThumbnailPath,
      url: getPublicFileUrl(PUBLIC_BUCKET, savedThumbnailPath),
      fileType: thumbnailFile.detectedMimeType,
      fileSize: thumbnailFile.size,
    };

    
    const previewImages = [];

    for (const image of files.previewImages) {
      const imagePath = `${productFolder}/${generateStorageFileName(
        "preview",
        image.detectedMimeType,
      )}`;

      const savedImagePath = await uploadFile(PUBLIC_BUCKET, imagePath, image);

      uploadedPublicFiles.push(savedImagePath);

      previewImages.push({
        path: savedImagePath,
        url: getPublicFileUrl(PUBLIC_BUCKET, savedImagePath),
        fileType: image.detectedMimeType,
        fileSize: image.size,
      });
    }

    
    const digitalFile = files.digitalFile[0];

    const digitalFilePath = `${productFolder}/${generateStorageFileName(
      "digital",
      digitalFile.detectedMimeType,
    )}`;

    const savedDigitalFilePath = await uploadFile(
      PRIVATE_BUCKET,
      digitalFilePath,
      digitalFile,
    );

    uploadedPrivateFiles.push(savedDigitalFilePath);

    const digitalProduct = {
      path: savedDigitalFilePath,
      fileType: digitalFile.detectedMimeType,
      fileSize: digitalFile.size,
    };

    
    const newProduct = {
      ...productData,

      _id: productId,
      categoryId,
      sellerId: new ObjectId(sellerId),

      thumbnail,
      previewImages,
      digitalFile: digitalProduct,

      status: "pending",

      createdAt: new Date(),
      updatedAt: new Date(),
    };

    
    await productsCollection.insertOne(newProduct);

    return newProduct;
  } catch (error) {
    
    await Promise.all([
      deleteFiles(PUBLIC_BUCKET, uploadedPublicFiles),
      deleteFiles(PRIVATE_BUCKET, uploadedPrivateFiles),
    ]);

    throw error;
  }
};
