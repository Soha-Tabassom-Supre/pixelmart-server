import { getDB } from "./database.js";

export const createIndexes = async () => {
  const db = getDB();

  await db.collection("users").createIndex({ email: 1 }, { unique: true });

  await db.collection("products").createIndex({
    sellerId: 1,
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

  await db
    .collection("categories")
    .createIndex(
      { nameKey: 1 },
      { unique: true, name: "unique_category_name" },
    );

  await db
    .collection("carts")
    .createIndex({ userId: 1 }, { unique: true, name: "unique_user_cart" });
  await db.collection("payments").createIndex(
    { tranId: 1 },
    {
      unique: true,
      name: "unique_payment_tran_id",
    },
  );
await db.collection("downloadHistory").createIndex({
  buyerId: 1,
  downloadedAt: -1,
});
  
await db.collection("payments").createIndex(
  { orderId: 1 },
  {
    unique: true,
    name: "unique_active_payment_per_order",
    partialFilterExpression: {
      status: {
        $in: ["initiated", "review_required", "late_success", "paid"],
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

  await db.collection("orders").createIndex({
    buyerId: 1,
    paymentStatus: 1,
    orderStatus: 1,
    "items.productId": 1,
  });

  await db.collection("orders").createIndex({
    "items.sellerId": 1,
    paymentStatus: 1,
    orderStatus: 1,
    createdAt: -1,
  });

  await db.collection("products").createIndex({
    status: 1,
    createdAt: -1,
    _id: 1,
  });

  await db.collection("payments").createIndex({
    createdAt: -1,
    _id: -1,
  });

  await db.collection("payments").createIndex({
    status: 1,
    createdAt: -1,
    _id: -1,
  });

  await db.collection("reviews").createIndex({
    createdAt: -1,
    _id: -1,
  });

  await db.collection("reviews").createIndex({
    isHidden: 1,
    createdAt: -1,
    _id: -1,
  });

  await db.collection("orders").createIndex({
    createdAt: -1,
    _id: -1,
  });

  await db.collection("orders").createIndex({
    orderStatus: 1,
    paymentStatus: 1,
    createdAt: -1,
    _id: -1,
  });

  await db.collection("products").createIndex({
    sellerId: 1,
    createdAt: -1,
    _id: -1,
  });


  await db.collection("products").createIndex({
    status: 1,
    regularPrice: 1,
    _id: 1,
  });

  await db.collection("products").createIndex({
    status: 1,
    regularPrice: -1,
    _id: 1,
  });
  await db.collection("products").createIndex({
    categoryId: 1,
    status: 1,
    createdAt: -1,
    _id: 1,
  });
  console.log("Database indexes created successfully.");
};
