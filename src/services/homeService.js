import { getDB } from "../config/database.js";


export const getFeaturedProducts = async () => {
  const productsCollection = getDB().collection("products");

  const products = await productsCollection
    .aggregate([
      {
        $match: {
          status: "approved",
          isFeatured: true,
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
          name: 1,
          description: 1,
          categoryId: 1,
          categoryName: "$category.name",
          sellerId: 1,
          sellerName: "$seller.name",
          regularPrice: 1,
          discountPrice: 1,
          thumbnail: 1,
          previewImages: 1,
          averageRating: 1,
          totalReviews: 1,
          createdAt: 1,
          featuredAt: 1,
        },
      },
      {
        $sort: {
          featuredAt: -1,
          _id: 1,
        },
      },
      {
        $limit: 6,
      },
    ])
    .toArray();

  return products;
};



export const getTrendingProducts = async () => {
  const productsCollection = getDB().collection("products");

  const products = await productsCollection
    .aggregate([
      {
        $match: {
          status: "approved",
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
            { $unwind: "$items" },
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
        $match: {
          salesCount: { $gt: 0 },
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
          name: 1,
          description: 1,
          categoryId: 1,
          categoryName: "$category.name",
          sellerId: 1,
          sellerName: "$seller.name",
          regularPrice: 1,
          discountPrice: 1,
          thumbnail: 1,
          previewImages: 1,
          averageRating: 1,
          totalReviews: 1,
          salesCount: 1,
          createdAt: 1,
        },
      },
      {
        $sort: {
          salesCount: -1,
          createdAt: -1,
          _id: 1,
        },
      },
      { $limit: 6 },
    ])
    .toArray();

  return products;
};


export const getFeaturedCreators = async () => {
  const usersCollection = getDB().collection("users");

  const creators = await usersCollection
    .aggregate([
      {
        $match: {
          role: "seller",
          sellerStatus: "active",
          accountStatus: "active",
        },
      },
      {
        $lookup: {
          from: "products",
          let: {
            sellerId: "$_id",
          },
          pipeline: [
            {
              $match: {
                status: "approved",
                $expr: {
                  $eq: ["$sellerId", "$$sellerId"],
                },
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
                  { $unwind: "$items" },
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
                      ratingSum: { $sum: "$rating" },
                      reviewCount: { $sum: 1 },
                    },
                  },
                ],
                as: "reviewData",
              },
            },
            {
              $addFields: {
                salesCount: {
                  $ifNull: [{ $arrayElemAt: ["$salesData.salesCount", 0] }, 0],
                },
                ratingSum: {
                  $ifNull: [{ $arrayElemAt: ["$reviewData.ratingSum", 0] }, 0],
                },
                reviewCount: {
                  $ifNull: [
                    { $arrayElemAt: ["$reviewData.reviewCount", 0] },
                    0,
                  ],
                },
              },
            },
            {
              $project: {
                salesData: 0,
                reviewData: 0,
                digitalFile: 0,
              },
            },
          ],
          as: "products",
        },
      },
      {
        $addFields: {
          totalProducts: { $size: "$products" },
          totalSales: { $sum: "$products.salesCount" },
          totalRating: { $sum: "$products.ratingSum" },
          totalReviews: { $sum: "$products.reviewCount" },
        },
      },
      {
        $match: {
          totalProducts: { $gt: 0 },
        },
      },
      {
        $addFields: {
          averageRating: {
            $round: [
              {
                $cond: [
                  { $gt: ["$totalReviews", 0] },
                  { $divide: ["$totalRating", "$totalReviews"] },
                  0,
                ],
              },
              2,
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          displayName: "$name",
          image: 1,
          totalProducts: 1,
          totalSales: 1,
          averageRating: 1,
          totalReviews: 1,
        },
      },
      {
        $sort: {
          totalSales: -1,
          averageRating: -1,
          totalProducts: -1,
          _id: 1,
        },
      },
      { $limit: 6 },
    ])
    .toArray();

  return creators;
};


export const getGenuineCustomerReviews = async () => {
  const reviewsCollection = getDB().collection("reviews");

  const reviews = await reviewsCollection
    .aggregate([
   
      {
        $match: {
          isHidden: { $ne: true },
        },
      },

   
      {
        $lookup: {
          from: "users",
          localField: "buyerId",
          foreignField: "_id",
          as: "buyer",
        },
      },
      {
        $unwind: "$buyer",
      },

   
      {
        $lookup: {
          from: "products",
          let: {
            productId: "$productId",
          },
          pipeline: [
            {
              $match: {
                status: "approved",
                $expr: {
                  $eq: ["$_id", "$$productId"],
                },
              },
            },
            {
              $project: {
                name: 1,
                thumbnail: 1,
              },
            },
          ],
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },

     
      {
        $project: {
          _id: 1,
          rating: 1,
          comment: 1,
          createdAt: 1,
          buyerName: "$buyer.name",
          productName: "$product.name",
          productThumbnail: "$product.thumbnail",
        },
      },

      {
        $sort: {
          createdAt: -1,
          _id: -1,
        },
      },

      {
        $limit: 6,
      },
    ])
    .toArray();

  return reviews;
};
