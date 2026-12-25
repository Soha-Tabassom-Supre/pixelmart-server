import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const getBuyerDashboard = async (buyerId) => {
  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  const db = getDB();
  const buyerObjectId = new ObjectId(buyerId);

  const ordersCollection = db.collection("orders");
  const reviewsCollection = db.collection("reviews");

  const [orderResults, totalReviews] = await Promise.all([
    ordersCollection
      .aggregate([
        {
          $match: {
            buyerId: buyerObjectId,
            paymentStatus: "paid",
            orderStatus: "completed",
          },
        },
        {
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalPurchases: { $sum: 1 },
                  totalSpent: { $sum: "$totalAmount" },
                },
              },
            ],

            purchasedProducts: [
              { $unwind: "$items" },
              {
                $group: {
                  _id: "$items.productId",
                },
              },
              {
                $count: "total",
              },
            ],

            recentPurchases: [
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $project: {
                  buyerId: 0,
                  paymentId: 0,
                },
              },
            ],
          },
        },
      ])
      .toArray(),

    reviewsCollection.countDocuments({
      buyerId: buyerObjectId,
    }),
  ]);

  const result = orderResults[0] || {};

  const summary = result.summary?.[0] || {
    totalPurchases: 0,
    totalSpent: 0,
  };

  const totalDownloadableProducts = result.purchasedProducts?.[0]?.total || 0;

  return {
    overview: {
      totalPurchases: summary.totalPurchases,
      totalSpent: Number(summary.totalSpent.toFixed(2)),
      totalDownloadableProducts,
      totalReviews,
      currency: "BDT",
    },

    recentPurchases: result.recentPurchases || [],

    recentlyAccessedDownloads: [],
  };
};
