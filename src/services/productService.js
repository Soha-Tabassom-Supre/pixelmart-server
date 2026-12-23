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



export const getApprovedProducts = async (
  search,
  categoryId,
  minPrice,
  maxPrice,
  sortBy,
  page = 1,
  limit = 10,
) => {
  const productsCollection = getDB().collection("products");

  const filter = {
    status: "approved",
  };

  if (search) {
    filter.name = {
      $regex: search,
      $options: "i",
    };
  }

  if (categoryId) {
    if (!ObjectId.isValid(categoryId)) {
      const error = new Error("Invalid category ID.");
      error.statusCode = 400;
      throw error;
    }

    filter.categoryId = new ObjectId(categoryId);
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.regularPrice = {};

    if (minPrice !== undefined) {
      filter.regularPrice.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.regularPrice.$lte = Number(maxPrice);
    }
  }

  let sort = {};

  if (sortBy === "price-low") {
    sort = { regularPrice: 1 };
  } else if (sortBy === "price-high") {
    sort = { regularPrice: -1 };
  } else {
    sort = { createdAt: -1 };
  }

  const skip = (page - 1) * limit;

  const totalProducts = await productsCollection.countDocuments(filter);
  const totalPages = Math.ceil(totalProducts / limit);

  const products = await productsCollection
    .find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();

  return {
    products,
    pagination: {
      totalProducts,
      currentPage: page,
      totalPages,
      limit,
    },
  };
};



export const getSellerProducts = async (sellerId) => {
  const productsCollection = getDB().collection("products");

  const products = await productsCollection
    .find({
      sellerId: new ObjectId(sellerId),
    })
    .sort({ createdAt: -1 })
    .toArray();

  return products;
};



export const updateSellerProduct = async (
  productId,
  sellerId,
  updateData,
  files,
) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  if (!/^[0-9a-fA-F]{24}$/.test(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  const productObjectId = new ObjectId(productId);
  const sellerObjectId = new ObjectId(sellerId);

  const product = await productsCollection.findOne({
    _id: productObjectId,
    sellerId: sellerObjectId,
  });

  if (!product) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  const updatedData = { ...updateData };

  if (updatedData.categoryId) {
    const category = await db.collection("categories").findOne({
      _id: new ObjectId(updatedData.categoryId),
      status: "active",
    });

    if (!category) {
      const error = new Error("Invalid or inactive category.");
      error.statusCode = 400;
      throw error;
    }

    updatedData.categoryId = new ObjectId(updatedData.categoryId);
  }


  const regularPrice = updatedData.regularPrice ?? product.regularPrice;

  const discountPrice =
    updatedData.discountPrice === undefined
      ? product.discountPrice
      : updatedData.discountPrice;

  if (
    discountPrice !== undefined &&
    discountPrice !== null &&
    discountPrice >= regularPrice
  ) {
    const error = new Error("Discount price must be lower than regular price.");
    error.statusCode = 400;
    throw error;
  }

  const unsetData = {};

  if (updatedData.discountPrice === null) {
    unsetData.discountPrice = "";
    delete updatedData.discountPrice;
  }

  const uploadedFiles = [];
  const oldFiles = [];

  const folder = `products/${productId}`;

  try {
  
    if (files?.thumbnail?.[0]) {
      const file = files.thumbnail[0];

      const path = `${folder}/${generateStorageFileName(
        "thumbnail",
        file.detectedMimeType,
      )}`;

      const savedPath = await uploadFile(PUBLIC_BUCKET, path, file);

      uploadedFiles.push({
        bucket: PUBLIC_BUCKET,
        path: savedPath,
      });

      if (product.thumbnail?.path) {
        oldFiles.push({
          bucket: PUBLIC_BUCKET,
          path: product.thumbnail.path,
        });
      }

      updatedData.thumbnail = {
        path: savedPath,
        url: getPublicFileUrl(PUBLIC_BUCKET, savedPath),
        fileType: file.detectedMimeType,
        fileSize: file.size,
      };
    }

    if (files?.previewImages?.length) {
      const newPreviews = [];

      for (const file of files.previewImages) {
        const path = `${folder}/previews/${generateStorageFileName(
          "preview",
          file.detectedMimeType,
        )}`;

        const savedPath = await uploadFile(PUBLIC_BUCKET, path, file);

        uploadedFiles.push({
          bucket: PUBLIC_BUCKET,
          path: savedPath,
        });

        newPreviews.push({
          path: savedPath,
          url: getPublicFileUrl(PUBLIC_BUCKET, savedPath),
          fileType: file.detectedMimeType,
          fileSize: file.size,
        });
      }

      for (const oldPreview of product.previewImages ?? []) {
        if (oldPreview.path) {
          oldFiles.push({
            bucket: PUBLIC_BUCKET,
            path: oldPreview.path,
          });
        }
      }

      updatedData.previewImages = newPreviews;
    }

 
    if (files?.digitalFile?.[0]) {
      const file = files.digitalFile[0];

      const path = `${folder}/private/${generateStorageFileName(
        "digital",
        file.detectedMimeType,
      )}`;

      const savedPath = await uploadFile(PRIVATE_BUCKET, path, file);

      uploadedFiles.push({
        bucket: PRIVATE_BUCKET,
        path: savedPath,
      });

      if (product.digitalFile?.path) {
        oldFiles.push({
          bucket: PRIVATE_BUCKET,
          path: product.digitalFile.path,
        });
      }

      updatedData.digitalFile = {
        path: savedPath,
        fileType: file.detectedMimeType,
        fileSize: file.size,
      };
    }


    const result = await productsCollection.updateOne(
      {
        _id: productObjectId,
        sellerId: sellerObjectId,
      },
      {
        $set: {
          ...updatedData,
          status: "pending",
          reviewedAt: null,
          reviewedBy: null,
          rejectionReason: null,
          updatedAt: new Date(),
        },
        ...(Object.keys(unsetData).length > 0 && {
          $unset: unsetData,
        }),
      },
    );

    if (result.matchedCount === 0) {
      const error = new Error("Product update failed.");
      error.statusCode = 409;
      throw error;
    }
  } catch (error) {

    for (const bucket of [PUBLIC_BUCKET, PRIVATE_BUCKET]) {
      const paths = uploadedFiles
        .filter((file) => file.bucket === bucket)
        .map((file) => file.path);

      await deleteFiles(bucket, paths);
    }

    throw error;
  }


  for (const bucket of [PUBLIC_BUCKET, PRIVATE_BUCKET]) {
    const paths = oldFiles
      .filter((file) => file.bucket === bucket)
      .map((file) => file.path);

    await deleteFiles(bucket, paths);
  }

  return {
    message: "Product updated and submitted for review.",
  };
};
