import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

const PLATFORM_COMMISSION_RATE = 0.1;
const SELLER_EARNING_RATE = 0.9;

const validateSellerId = (sellerId) => {
  if (!ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid seller ID.");
    error.statusCode = 400;
    throw error;
  }
};

const getPagination = (page, limit) => {
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));

  return {
    page: currentPage,
    limit: pageSize,
    skip: (currentPage - 1) * pageSize,
  };
};


export const getSellerSales = async (sellerId, page = 1, limit = 10) => {
  validateSellerId(sellerId);

  const db = getDB();
  const sellerObjectId = new ObjectId(sellerId);

  const pagination = getPagination(page, limit);

  const matchStage = {
    paymentStatus: "paid",
    orderStatus: "completed",
    "items.sellerId": sellerObjectId,
  };

  const [result] = await db
    .collection("orders")
    .aggregate([
      { $match: matchStage },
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
          sellerGrossSales: {
            $sum: "$sellerItems.subtotal",
          },
          totalItemsSold: {
            $sum: "$sellerItems.quantity",
          },
        },
      },
      {
        $facet: {
          sales: [
            { $sort: { createdAt: -1 } },
            { $skip: pagination.skip },
            { $limit: pagination.limit },
            {
              $project: {
                _id: 0,
                orderId: "$_id",
                createdAt: 1,
                items: "$sellerItems",
                totalItemsSold: 1,
                grossSales: "$sellerGrossSales",
                platformCommission: {
                  $multiply: ["$sellerGrossSales", PLATFORM_COMMISSION_RATE],
                },
                netEarnings: {
                  $multiply: ["$sellerGrossSales", SELLER_EARNING_RATE],
                },
              },
            },
          ],
          totalCount: [{ $count: "count" }],
        },
      },
    ])
    .toArray();

  const total = result?.totalCount[0]?.count || 0;

  return {
    sales: result?.sales || [],
    pagination: {
      currentPage: pagination.page,
      limit: pagination.limit,
      totalItems: total,
      totalPages: Math.ceil(total / pagination.limit),
      hasNextPage: pagination.page < Math.ceil(total / pagination.limit),
      hasPreviousPage: pagination.page > 1,
    },
    currency: "BDT",
  };
};


export const getSellerEarnings = async (sellerId) => {
  validateSellerId(sellerId);

  const db = getDB();
  const sellerObjectId = new ObjectId(sellerId);

  const [result] = await db
    .collection("orders")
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
          sellerGrossSales: {
            $sum: "$sellerItems.subtotal",
          },
          sellerQuantity: {
            $sum: "$sellerItems.quantity",
          },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalItemsSold: { $sum: "$sellerQuantity" },
          grossSales: { $sum: "$sellerGrossSales" },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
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
    ])
    .toArray();

  const earnings = result || {
    totalOrders: 0,
    totalItemsSold: 0,
    grossSales: 0,
    platformCommission: 0,
    netEarnings: 0,
  };

  return {
    totalOrders: earnings.totalOrders,
    totalItemsSold: earnings.totalItemsSold,
    grossSales: Number(earnings.grossSales.toFixed(2)),
    platformCommission: Number(earnings.platformCommission.toFixed(2)),
    netEarnings: Number(earnings.netEarnings.toFixed(2)),
    commissionRate: "10%",
    sellerEarningRate: "90%",
    currency: "BDT",
  };
};
