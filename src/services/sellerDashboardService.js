import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

const PLATFORM_COMMISSION_RATE = 0.1;
const SELLER_EARNING_RATE = 0.9;

export const getSellerDashboard = async (sellerId) => {
  if (!ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const db = getDB();
  const sellerObjectId = new ObjectId(sellerId);

  const productsCollection = db.collection("products");
  const ordersCollection = db.collection("orders");
  const reviewsCollection = db.collection("reviews");

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const [productStats, orderResults, ratingResults] = await Promise.all([

    productsCollection
      .aggregate([
        {
          $match: {
            sellerId: sellerObjectId,
          },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),

    ordersCollection
      .aggregate([
        {
          $match: {
            paymentStatus: "paid",
            orderStatus: "completed",
            "items.sellerId": sellerObjectId,
          },
        },
        {
          $project: {
            createdAt: 1,
            sellerItems: {
              $filter: {
                input: "$items",
                as: "item",
                cond: {
                  $eq: ["$$item.sellerId", sellerObjectId],
                },
              },
            },
          },
        },
        {
          $addFields: {
            sellerTotal: {
              $sum: "$sellerItems.subtotal",
            },
            sellerQuantity: {
              $sum: "$sellerItems.quantity",
            },
          },
        },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  totalItemsSold: { $sum: "$sellerQuantity" },
                  grossSales: { $sum: "$sellerTotal" },
                },
              },
            ],

            recentOrders: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  _id: 0,
                  orderId: "$_id",
                  items: "$sellerItems",
                  sellerTotal: 1,
                  createdAt: 1,
                },
              },
            ],

            monthlySales: [
              {
                $match: {
                  createdAt: { $gte: startDate },
                },
              },
              { $unwind: "$sellerItems" },
              {
                $group: {
                  _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" },
                  },
                  totalOrders: { $addToSet: "$_id" },
                  totalItemsSold: {
                    $sum: "$sellerItems.quantity",
                  },
                  grossSales: {
                    $sum: "$sellerItems.subtotal",
                  },
                },
              },
              {
                $project: {
                  _id: 0,
                  year: "$_id.year",
                  month: "$_id.month",
                  totalOrders: { $size: "$totalOrders" },
                  totalItemsSold: 1,
                  grossSales: 1,
                  platformCommission: {
                    $multiply: ["$grossSales", PLATFORM_COMMISSION_RATE],
                  },
                  netEarnings: {
                    $multiply: ["$grossSales", SELLER_EARNING_RATE],
                  },
                },
              },
              { $sort: { year: 1, month: 1 } },
            ],

            bestSellingProducts: [
              { $unwind: "$sellerItems" },
              {
                $group: {
                  _id: "$sellerItems.productId",
                  productName: {
                    $first: "$sellerItems.productName",
                  },
                  totalQuantitySold: {
                    $sum: "$sellerItems.quantity",
                  },
                  grossSales: {
                    $sum: "$sellerItems.subtotal",
                  },
                },
              },
              {
                $project: {
                  _id: 0,
                  productId: "$_id",
                  productName: 1,
                  totalQuantitySold: 1,
                  grossSales: 1,
                  netEarnings: {
                    $multiply: ["$grossSales", SELLER_EARNING_RATE],
                  },
                },
              },
              { $sort: { totalQuantitySold: -1 } },
              { $limit: 5 },
            ],
          },
        },
      ])
      .toArray(),

    reviewsCollection
      .aggregate([
        {
          $match: {
            isHidden: { $ne: true },
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "productId",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $match: {
            "product.sellerId": sellerObjectId,
          },
        },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  const productCounts = {
    totalProducts: 0,
    approvedProducts: 0,
    pendingProducts: 0,
    rejectedProducts: 0,
  };

  for (const item of productStats) {
    productCounts.totalProducts += item.count;

    if (item._id === "approved") {
      productCounts.approvedProducts = item.count;
    } else if (item._id === "pending") {
      productCounts.pendingProducts = item.count;
    } else if (item._id === "rejected") {
      productCounts.rejectedProducts = item.count;
    }
  }

  const results = orderResults[0] || {};

  const summary = results.summary?.[0] || {
    totalOrders: 0,
    totalItemsSold: 0,
    grossSales: 0,
  };

  const grossSales = summary.grossSales || 0;

  const platformCommission = grossSales * PLATFORM_COMMISSION_RATE;

  const netEarnings = grossSales * SELLER_EARNING_RATE;

  const rating = ratingResults[0] || {
    averageRating: 0,
    totalReviews: 0,
  };

  return {
    products: productCounts,

    sales: {
      totalOrders: summary.totalOrders,
      totalItemsSold: summary.totalItemsSold,
      grossSales: Number(grossSales.toFixed(2)),
      platformCommission: Number(platformCommission.toFixed(2)),
      netEarnings: Number(netEarnings.toFixed(2)),
      currency: "BDT",
    },

    ratings: {
      averageRating: Number((rating.averageRating || 0).toFixed(2)),
      totalReviews: rating.totalReviews || 0,
    },

    monthlySales: (results.monthlySales || []).map((item) => ({
      ...item,
      grossSales: Number(item.grossSales.toFixed(2)),
      platformCommission: Number(item.platformCommission.toFixed(2)),
      netEarnings: Number(item.netEarnings.toFixed(2)),
    })),

    bestSellingProducts: results.bestSellingProducts || [],

    recentOrders: results.recentOrders || [],
  };
};
