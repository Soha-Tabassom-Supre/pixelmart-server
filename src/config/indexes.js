import { getDB } from "./database.js";

export const createIndexes = async () => {
  const db = getDB();

  await db.collection("users").createIndex({ email: 1 }, { unique: true });

  await db.collection("products").createIndex({
    sellerId: 1,
    status: 1,
  });

  await db.collection("products").createIndex({
    categoryId: 1,
    status: 1,
  });

  await db.collection("orders").createIndex({
    buyerId: 1,
    createdAt: -1,
  });

  await db.collection("orders").createIndex({
    "items.sellerId": 1,
    createdAt: -1,
  });

  await db.collection("payments").createIndex(
    { tranId: 1 },
    {
      unique: true,
      name: "unique_payment_tran_id",
    },
  );

  await db.collection("payments").createIndex(
    { orderId: 1 },
    {
      unique: true,
      name: "unique_active_payment_per_order",
      partialFilterExpression: {
        status: {
          $in: ["initiated", "review_required", "paid"],
        },
      },
    },
  );

  await db
    .collection("reviews")
    .createIndex({ buyerId: 1, productId: 1 }, { unique: true });

  await db.collection("reviews").createIndex({
    productId: 1,
    createdAt: -1,
  });

  console.log("Database indexes created successfully.");
};
