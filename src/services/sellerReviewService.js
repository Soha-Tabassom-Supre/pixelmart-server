import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const getSellerReviews = async (
  sellerId,
  page = 1,
  limit = 10,
  productId,
  rating,
) => {
  if (!ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const currentPage = Number(page);
  const pageSize = Number(limit);

  if (
    !Number.isInteger(currentPage) ||
    currentPage < 1 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50
  ) {
    const error = new Error("Invalid pagination parameters.");
    error.statusCode = 400;
    throw error;
  }

  const sellerObjectId = new ObjectId(sellerId);

  
  if (productId && !ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  if (
    rating !== undefined &&
    (!Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5)
  ) {
    const error = new Error("Rating must be between 1 and 5.");
    error.statusCode = 400;
    throw error;
  }

  const matchStage = {
    isHidden: { $ne: true },
  };

  if (productId) {
    matchStage.productId = new ObjectId(productId);
  }

  if (rating !== undefined) {
    matchStage.rating = Number(rating);
  }


  const skip = (currentPage - 1) * pageSize;

  const [result] = await getDB()
    .collection("reviews")
    .aggregate([
      { $match: matchStage },

      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },

      { $unwind: "$product" },

      // Only include products owned by this seller.
      {
        $match: {
          "product.sellerId": sellerObjectId,
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "buyerId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                name: 1,
              },
            },
          ],
          as: "buyer",
        },
      },

      {
        $unwind: {
          path: "$buyer",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $facet: {
          reviews: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: pageSize },
            {
              $project: {
                _id: 1,
                rating: 1,
                comment: 1,
                createdAt: 1,
                updatedAt: 1,
                buyer: {
                  name: { $ifNull: ["$buyer.name", "Buyer"] },
                },
                product: {
                  _id: "$product._id",
                  name: "$product.name",
                },
              },
            },
          ],

          totalCount: [{ $count: "count" }],

          ratingSummary: [
            {
              $group: {
                _id: "$rating",
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ],
        },
      },
    ])
    .toArray();

  const totalReviews = result?.totalCount[0]?.count || 0;

  return {
    reviews: result?.reviews || [],

    ratingSummary: result?.ratingSummary || [],

    pagination: {
      totalReviews,
      currentPage,
      totalPages: Math.ceil(totalReviews / pageSize),
      limit: pageSize,
    },
  };
};
