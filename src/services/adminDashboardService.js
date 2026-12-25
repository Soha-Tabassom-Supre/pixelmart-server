import { getDB } from "../config/database.js";

export const getAdminDashboard = async () => {
  const db = getDB();

  const usersCollection = db.collection("users");
  const productsCollection = db.collection("products");
  const ordersCollection = db.collection("orders");
  const categoriesCollection = db.collection("categories");

  const now = new Date();
  const startDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
  );

  const [
    userStats,
    productStats,
    orderStats,
    monthlySales,
    monthlyRegistrations,
    categoryDistribution,
    pendingSellerApplications,
  ] = await Promise.all([

    usersCollection
      .aggregate([
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),

   
    productsCollection
      .aggregate([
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
          $facet: {
            summary: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                },
              },
            ],
            paidSummary: [
              {
                $match: {
                  paymentStatus: "paid",
                  orderStatus: "completed",
                },
              },
              {
                $group: {
                  _id: null,
                  paidOrders: { $sum: 1 },
                  grossRevenue: { $sum: "$totalAmount" },
                },
              },
            ],
            paymentStatuses: [
              {
                $group: {
                  _id: "$paymentStatus",
                  count: { $sum: 1 },
                },
              },
            ],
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
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
      ])
      .toArray(),


    usersCollection
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            totalUsers: { $sum: 1 },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
          },
        },
      ])
      .toArray(),

    productsCollection
      .aggregate([
        {
          $match: {
            status: "approved",
          },
        },
        {
          $group: {
            _id: "$categoryId",
            totalProducts: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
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
          $project: {
            _id: 0,
            categoryId: "$_id",
            categoryName: {
              $ifNull: [
                "$category.name",
                {
                  $ifNull: ["$category.categoryName", "Uncategorized"],
                },
              ],
            },
            totalProducts: 1,
          },
        },
        {
          $sort: {
            totalProducts: -1,
          },
        },
      ])
      .toArray(),

    usersCollection.countDocuments({
      sellerStatus: "pending",
    }),
  ]);

 
  const users = {
    totalUsers: 0,
    totalBuyers: 0,
    totalSellers: 0,
    totalAdmins: 0,
  };

  for (const item of userStats) {
    users.totalUsers += item.count;

    if (item._id === "buyer") {
      users.totalBuyers = item.count;
    } else if (item._id === "seller") {
      users.totalSellers = item.count;
    } else if (item._id === "admin") {
      users.totalAdmins = item.count;
    }
  }


  const products = {
    totalProducts: 0,
    approvedProducts: 0,
    pendingProducts: 0,
    rejectedProducts: 0,
  };

  for (const item of productStats) {
    products.totalProducts += item.count;

    if (item._id === "approved") {
      products.approvedProducts = item.count;
    } else if (item._id === "pending") {
      products.pendingProducts = item.count;
    } else if (item._id === "rejected") {
      products.rejectedProducts = item.count;
    }
  }

  const orderSummary = orderStats[0] || {};

  const totalOrders = orderSummary.summary?.[0]?.totalOrders || 0;

  const paidSummary = orderSummary.paidSummary?.[0] || {};

  const paymentStatuses = {};

  for (const item of orderSummary.paymentStatuses || []) {
    paymentStatuses[item._id || "unknown"] = item.count;
  }

  return {
    users: {
      ...users,
      pendingSellerApplications,
    },

    products,

    orders: {
      totalOrders,
      paidOrders: paidSummary.paidOrders || 0,
      grossRevenue: Number((paidSummary.grossRevenue || 0).toFixed(2)),
      currency: "BDT",
      paymentStatuses,
    },

    monthlySales: monthlySales.map((item) => ({
      year: item._id.year,
      month: item._id.month,
      totalOrders: item.totalOrders,
      totalRevenue: Number(item.totalRevenue.toFixed(2)),
    })),

    monthlyRegistrations: monthlyRegistrations.map((item) => ({
      year: item._id.year,
      month: item._id.month,
      totalUsers: item.totalUsers,
    })),

    categoryDistribution,

    generatedAt: new Date(),
  };
};
