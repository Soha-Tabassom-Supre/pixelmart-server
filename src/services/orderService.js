import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const createOrder = async (buyerId) => {
  const db = getDB();

  const cartsCollection = db.collection("carts");
  const productsCollection = db.collection("products");
  const ordersCollection = db.collection("orders");

  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  const buyerObjectId = new ObjectId(buyerId);

  const cart = await cartsCollection.findOne({
    userId: buyerObjectId,
  });

  if (!cart || cart.items.length === 0) {
    const error = new Error("Your cart is empty.");
    error.statusCode = 400;
    throw error;
  }

  const productIds = cart.items.map((item) => item.productId);

  const products = await productsCollection
    .find({
      _id: { $in: productIds },
      status: "approved",
    })
    .toArray();

  if (products.length !== cart.items.length) {
    const error = new Error(
      "One or more products in your cart are no longer available.",
    );
    error.statusCode = 400;
    throw error;
  }

  let totalAmount = 0;

  const orderItems = cart.items.map((cartItem) => {
    const product = products.find((product) =>
      product._id.equals(cartItem.productId),
    );

    if (!product) {
      const error = new Error("Product not found.");
      error.statusCode = 400;
      throw error;
    }

    const unitPrice =
      product.discountPrice != null &&
      product.discountPrice < product.regularPrice
        ? product.discountPrice
        : product.regularPrice;

    const subtotal = unitPrice * cartItem.quantity;

    totalAmount += subtotal;

    return {
      productId: product._id,
      sellerId: product.sellerId,
      productName: product.name,
      thumbnail: product.thumbnail,
      unitPrice,
      quantity: cartItem.quantity,
      subtotal,
    };
  });

  const newOrder = {
    buyerId: buyerObjectId,
    items: orderItems,
    totalAmount,
    currency: "BDT",
    orderStatus: "pending",
    paymentStatus: "unpaid",
    paymentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await ordersCollection.insertOne(newOrder);

  return {
    message: "Order created successfully.",
    orderId: result.insertedId,
    order: newOrder,
  };
};

export const createBuyNowOrder = async (buyerId, productId) => {
  const db = getDB();
  const productsCollection = db.collection("products");
  const ordersCollection = db.collection("orders");

  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  const buyerObjectId = new ObjectId(buyerId);
  const productObjectId = new ObjectId(productId);

  const product = await productsCollection.findOne({
    _id: productObjectId,
    status: "approved",
  });
if (!product) {
  const error = new Error("Product not found or unavailable.");
  error.statusCode = 404;
  throw error;
}

  const unitPrice =
    product.discountPrice != null &&
    product.discountPrice < product.regularPrice
      ? product.discountPrice
      : product.regularPrice;

  const newOrder = {
    buyerId: buyerObjectId,
    items: [
      {
        productId: product._id,
        sellerId: product.sellerId,
        productName: product.name,
        thumbnail: product.thumbnail,
        unitPrice,
        quantity: 1,
        subtotal: unitPrice,
      },
    ],
    totalAmount: unitPrice,
    currency: "BDT",
    orderStatus: "pending",
    paymentStatus: "unpaid",
    paymentId: null,
    checkoutType: "buy_now",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await ordersCollection.insertOne(newOrder);

  return {
    message: "Buy Now order created successfully.",
    orderId: result.insertedId,
    order: newOrder,
  };
};

export const getBuyerOrders = async (buyerId) => {
  const ordersCollection = getDB().collection("orders");

  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  const orders = await ordersCollection
    .find({
      buyerId: new ObjectId(buyerId),
    })
    .sort({ createdAt: -1 })
    .toArray();

  return orders;
};

export const getBuyerOrderById = async (buyerId, orderId) => {
  const ordersCollection = getDB().collection("orders");

  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(orderId)) {
    const error = new Error("Invalid order ID.");
    error.statusCode = 400;
    throw error;
  }

  const order = await ordersCollection.findOne({
    _id: new ObjectId(orderId),
    buyerId: new ObjectId(buyerId),
  });

  if (!order) {
    const error = new Error("Order not found.");
    error.statusCode = 404;
    throw error;
  }

  return order;
};

export const getSellerOrders = async (sellerId) => {
  const ordersCollection = getDB().collection("orders");

  if (!ObjectId.isValid(sellerId)) {
    const error = new Error("Invalid seller ID.");
    error.statusCode = 400;
    throw error;
  }

  const orders = await ordersCollection
    .find({
      paymentStatus: "paid",
      "items.sellerId": new ObjectId(sellerId),
    })
    .sort({ createdAt: -1 })
    .toArray();

  const sellerOrders = orders.map((order) => {
    const sellerItems = order.items.filter((item) =>
      item.sellerId.equals(new ObjectId(sellerId)),
    );

    const sellerTotal = sellerItems.reduce(
      (total, item) => total + item.subtotal,
      0,
    );

    return {
      orderId: order._id,
      buyerId: order.buyerId,
      items: sellerItems,
      sellerTotal,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
    };
  });

  return sellerOrders;
};

export const getAllOrders = async (
  page = 1,
  limit = 10,
  orderStatus,
  paymentStatus,
) => {
  const ordersCollection = getDB().collection("orders");

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    const error = new Error("Invalid pagination parameters.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (orderStatus) {
    filter.orderStatus = orderStatus;
  }

  if (paymentStatus) {
    filter.paymentStatus = paymentStatus;
  }

  const skip = (page - 1) * limit;

  const [orders, totalOrders] = await Promise.all([
    ordersCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    ordersCollection.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalOrders / limit);

  return {
    orders,
    pagination: {
      totalOrders,
      currentPage: page,
      totalPages,
      limit,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export const getAdminOrderById = async (orderId) => {
  const ordersCollection = getDB().collection("orders");

  if (!ObjectId.isValid(orderId)) {
    const error = new Error("Invalid order ID.");
    error.statusCode = 400;
    throw error;
  }

  const order = await ordersCollection.findOne({
    _id: new ObjectId(orderId),
  });

  if (!order) {
    const error = new Error("Order not found.");
    error.statusCode = 404;
    throw error;
  }

  return order;
};