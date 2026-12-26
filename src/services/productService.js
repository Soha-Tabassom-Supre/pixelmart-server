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

const publicProductProjection = {
  digitalFile: 0,
};

export const createProduct = async (productData, sellerId, files) => {
  const db = getDB();

  const categoriesCollection = db.collection("categories");
  const productsCollection = db.collection("products");

  const categoryId = new ObjectId(productData.categoryId);

  const category = await categoriesCollection.findOne({
    _id: categoryId,
    isActive: true,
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

export const getApprovedProducts = async ({
  search,
  categoryId,
  minPrice,
  maxPrice,
  minRating,
  fileType,
  sortBy = "newest",
  page = 1,
  limit = 10,
}) => {
  const db = getDB();
  const productsCollection = db.collection("products");

  const filter = {
    status: "approved",
  };

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchRegex = {
      $regex: escapedSearch,
      $options: "i",
    };

    filter.$or = [
      { name: searchRegex },
      { description: searchRegex },
      { tags: searchRegex },
    ];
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
      filter.regularPrice.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      filter.regularPrice.$lte = maxPrice;
    }
  }

  if (fileType) {
    const mimeTypes = {
      pdf: "application/pdf",
      zip: "application/zip",
    };

    filter["digitalFile.fileType"] = mimeTypes[fileType];
  }

  let sort = {};

  if (sortBy === "price-low") {
    sort = { regularPrice: 1, _id: 1 };
  } else if (sortBy === "price-high") {
    sort = { regularPrice: -1, _id: 1 };
  } else if (sortBy === "best-selling") {
    sort = { salesCount: -1, createdAt: -1, _id: 1 };
  } else {
    sort = { createdAt: -1, _id: 1 };
  }

  const pipeline = [
    {
      $match: filter,
    },
  ];

  if (sortBy === "best-selling") {
    pipeline.push(
      {
        $lookup: {
          from: "orders",
          let: {
            productId: "$_id",
            sellerId: "$sellerId",
          },
          pipeline: [
            {
              $match: {
                paymentStatus: "paid",
                orderStatus: "completed",
              },
            },
            {
              $unwind: "$items",
            },
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$items.productId", "$$productId"] },
                    { $eq: ["$items.sellerId", "$$sellerId"] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                salesCount: {
                  $sum: "$items.quantity",
                },
              },
            },
          ],
          as: "salesData",
        },
      },
      {
        $addFields: {
          salesCount: {
            $ifNull: [{ $arrayElemAt: ["$salesData.salesCount", 0] }, 0],
          },
        },
      },
      {
        $project: {
          salesData: 0,
        },
      },
    );
  }

  pipeline.push(
    {
      $lookup: {
        from: "reviews",
        let: {
          productId: "$_id",
        },
        pipeline: [
          {
            $match: {
              isHidden: { $ne: true },
              $expr: {
                $eq: ["$productId", "$$productId"],
              },
            },
          },
          {
            $group: {
              _id: null,
              averageRating: { $avg: "$rating" },
              totalReviews: { $sum: 1 },
            },
          },
        ],
        as: "ratingData",
      },
    },
    {
      $addFields: {
        averageRating: {
          $round: [
            {
              $ifNull: [{ $arrayElemAt: ["$ratingData.averageRating", 0] }, 0],
            },
            2,
          ],
        },
        totalReviews: {
          $ifNull: [{ $arrayElemAt: ["$ratingData.totalReviews", 0] }, 0],
        },
      },
    },
    {
      $project: {
        ratingData: 0,
      },
    },
  );

  if (minRating !== undefined) {
    pipeline.push({
      $match: {
        averageRating: { $gte: minRating },
      },
    });
  }

  pipeline.push(
    {
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "category",
      },
    },
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "sellerId",
        foreignField: "_id",
        pipeline: [
          {
            $project: {
              name: 1,
            },
          },
        ],
        as: "seller",
      },
    },
    {
      $unwind: {
        path: "$seller",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        categoryName: {
          $ifNull: ["$category.name", "Uncategorized"],
        },
        sellerName: {
          $ifNull: ["$seller.name", "Unknown seller"],
        },
      },
    },
    {
      $project: {
        ...publicProductProjection,
        category: 0,
        seller: 0,
      },
    },
  );

  const skip = (page - 1) * limit;

  pipeline.push({
    $facet: {
      products: [{ $sort: sort }, { $skip: skip }, { $limit: limit }],
      metadata: [{ $count: "totalProducts" }],
    },
  });

  const [result] = await productsCollection.aggregate(pipeline).toArray();

  const totalProducts = result.metadata[0]?.totalProducts ?? 0;

  return {
    products: result.products,
    pagination: {
      totalProducts,
      currentPage: page,
      totalPages: Math.ceil(totalProducts / limit),
      limit,
    },
  };
};


export const getPublicProductById = async (productId) => {
  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  const products = await getDB()
    .collection("products")
    .aggregate([
      {
        $match: {
          _id: new ObjectId(productId),
          status: "approved",
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "sellerId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
              },
            },
          ],
          as: "seller",
        },
      },
      {
        $unwind: {
          path: "$seller",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "reviews",
          let: {
            productId: "$_id",
          },
          pipeline: [
            {
              $match: {
                isHidden: { $ne: true },
                $expr: {
                  $eq: ["$productId", "$$productId"],
                },
              },
            },
            {
              $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                totalReviews: { $sum: 1 },
              },
            },
          ],
          as: "ratingData",
        },
      },
      {
        $addFields: {
          categoryName: {
            $ifNull: ["$category.name", "Uncategorized"],
          },
          sellerName: {
            $ifNull: ["$seller.name", "Unknown seller"],
          },
          averageRating: {
            $round: [
              {
                $ifNull: [
                  { $arrayElemAt: ["$ratingData.averageRating", 0] },
                  0,
                ],
              },
              2,
            ],
          },
          totalReviews: {
            $ifNull: [{ $arrayElemAt: ["$ratingData.totalReviews", 0] }, 0],
          },
        },
      },
      {
        $project: {
          ...publicProductProjection,
          category: 0,
          seller: 0,
          ratingData: 0,
        },
      },
    ])
    .toArray();

  if (!products.length) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  return products[0];
};


export const getSellerProducts = async (sellerId) => {
  if (!ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const sellerObjectId = new ObjectId(sellerId);

  const products = await getDB()
    .collection("products")
    .aggregate([
      {
        $match: {
          sellerId: sellerObjectId,
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "orders",
          let: {
            productId: "$_id",
            sellerId: "$sellerId",
          },
          pipeline: [
            {
              $match: {
                paymentStatus: "paid",
                orderStatus: "completed",
              },
            },
            {
              $unwind: "$items",
            },
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$items.productId", "$$productId"] },
                    { $eq: ["$items.sellerId", "$$sellerId"] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                salesCount: {
                  $sum: "$items.quantity",
                },
              },
            },
          ],
          as: "salesData",
        },
      },
      {
        $lookup: {
          from: "reviews",
          let: {
            productId: "$_id",
          },
          pipeline: [
            {
              $match: {
                isHidden: { $ne: true },
                $expr: {
                  $eq: ["$productId", "$$productId"],
                },
              },
            },
            {
              $group: {
                _id: null,
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 },
              },
            },
          ],
          as: "reviewData",
        },
      },
      {
        $addFields: {
          categoryName: {
            $ifNull: ["$category.name", "Uncategorized"],
          },
          salesCount: {
            $ifNull: [{ $arrayElemAt: ["$salesData.salesCount", 0] }, 0],
          },
          averageRating: {
            $round: [
              {
                $ifNull: [
                  { $arrayElemAt: ["$reviewData.averageRating", 0] },
                  0,
                ],
              },
              2,
            ],
          },
          reviewCount: {
            $ifNull: [{ $arrayElemAt: ["$reviewData.reviewCount", 0] }, 0],
          },
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $project: {
          category: 0,
          salesData: 0,
          reviewData: 0,
        },
      },
    ])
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

  if (product.status === "archived") {
    const error = new Error("Archived products cannot be updated.");
    error.statusCode = 409;
    throw error;
  }

  const updatedData = { ...updateData };

  if (updatedData.categoryId) {
    if (!ObjectId.isValid(updatedData.categoryId)) {
      const error = new Error("Invalid category ID.");
      error.statusCode = 400;
      throw error;
    }

    const category = await db.collection("categories").findOne({
      _id: new ObjectId(updatedData.categoryId),
      isActive: true,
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


export const archiveSellerProduct = async (productId, sellerId) => {
  if (!ObjectId.isValid(productId) || !ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid product or seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const productsCollection = getDB().collection("products");

  const result = await productsCollection.updateOne(
    {
      _id: new ObjectId(productId),
      sellerId: new ObjectId(sellerId),
      status: { $in: ["pending", "approved", "rejected"] },
    },
    {
      $set: {
        status: "archived",
        archivedAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    const error = new Error(
      "Product not found, already archived, or archive not permitted.",
    );
    error.statusCode = 404;
    throw error;
  }

  return {
    message: "Product archived successfully.",
  };
};


export const getSellerProductById = async (productId, sellerId) => {
  if (!ObjectId.isValid(productId) || !ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid product or seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const product = await getDB()
    .collection("products")
    .findOne({
      _id: new ObjectId(productId),
      sellerId: new ObjectId(sellerId),
    });

  if (!product) {
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }

  return product;
};
