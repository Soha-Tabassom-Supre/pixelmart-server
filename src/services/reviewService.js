import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const createReview = async (buyerId, productId, rating, comment) => {
  const db = getDB();

  const reviewsCollection = db.collection("reviews");
  const ordersCollection = db.collection("orders");
  const productsCollection = db.collection("products");

  if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(productId)) {
    const error = new Error("Invalid buyer or product ID.");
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
    const error = new Error("Product not found.");
    error.statusCode = 404;
    throw error;
  }


if (product.sellerId?.toString() === buyerObjectId.toString()) {
  const error = new Error("You cannot review your own product.");
  error.statusCode = 403;
  throw error;
}

  const existingReview = await reviewsCollection.findOne({
    buyerId: buyerObjectId,
    productId: productObjectId,
  });

  if (existingReview) {
    const error = new Error("You have already reviewed this product.");
    error.statusCode = 409;
    throw error;
  }

  const completedOrder = await ordersCollection.findOne({
    buyerId: buyerObjectId,
    paymentStatus: "paid",
    orderStatus: "completed",
    "items.productId": productObjectId,
  });

  if (!completedOrder) {
    const error = new Error(
      "You can only review products you have successfully purchased.",
    );
    error.statusCode = 403;
    throw error;
  }

  const now = new Date();

  const review = {
    buyerId: buyerObjectId,
    productId: productObjectId,
    rating,
    comment,
    isHidden: false,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await reviewsCollection.insertOne(review);

    return {
      message: "Review submitted successfully.",
      review: {
        _id: result.insertedId,
        ...review,
      },
    };
  } catch (error) {
    if (error.code === 11000) {
      const duplicateError = new Error(
        "You have already reviewed this product.",
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  }
};

export const getProductReviews = async (productId, page = 1, limit = 10) => {
  const db = getDB();

  const reviewsCollection = db.collection("reviews");
  const usersCollection = db.collection("users");

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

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

  const productObjectId = new ObjectId(productId);

  const filter = {
    productId: productObjectId,
    isHidden: { $ne: true },
  };

  const skip = (page - 1) * limit;

  const [reviews, totalReviews] = await Promise.all([
    reviewsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    reviewsCollection.countDocuments(filter),
  ]);

  const buyerIds = [
    ...new Map(
      reviews.map((review) => [review.buyerId.toString(), review.buyerId]),
    ).values(),
  ];

  const buyers = await usersCollection
    .find({ _id: { $in: buyerIds } }, { projection: { name: 1 } })
    .toArray();

  const buyerMap = new Map(
    buyers.map((buyer) => [buyer._id.toString(), buyer.name]),
  );

  const populatedReviews = reviews.map((review) => ({
    ...review,
    buyerName: buyerMap.get(review.buyerId.toString()) || "Buyer",
  }));

  return {
    reviews: populatedReviews,
    pagination: {
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit),
      limit,
    },
  };
};

export const updateReview = async (buyerId, reviewId, updates) => {
  const reviewsCollection = getDB().collection("reviews");

  if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(reviewId)) {
    const error = new Error("Invalid buyer or review ID.");
    error.statusCode = 400;
    throw error;
  }

  const updateData = {
    updatedAt: new Date(),
  };

  if (updates.rating !== undefined) {
    updateData.rating = updates.rating;
  }

  if (updates.comment !== undefined) {
    updateData.comment = updates.comment;
  }

  const result = await reviewsCollection.findOneAndUpdate(
    {
      _id: new ObjectId(reviewId),
      buyerId: new ObjectId(buyerId),
    },
    {
      $set: updateData,
    },
    {
      returnDocument: "after",
    },
  );

  if (!result) {
    const error = new Error("Review not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    message: "Review updated successfully.",
    review: result,
  };
};

export const deleteReview = async (buyerId, reviewId) => {
  const reviewsCollection = getDB().collection("reviews");

  if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(reviewId)) {
    const error = new Error("Invalid buyer or review ID.");
    error.statusCode = 400;
    throw error;
  }

  const result = await reviewsCollection.deleteOne({
    _id: new ObjectId(reviewId),
    buyerId: new ObjectId(buyerId),
  });

  if (result.deletedCount === 0) {
    const error = new Error("Review not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    message: "Review deleted successfully.",
  };
};


export const getAllReviews = async (page = 1, limit = 10, status = "all") => {
  const db = getDB();
  const reviewsCollection = db.collection("reviews");
  const usersCollection = db.collection("users");
  const productsCollection = db.collection("products");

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

  if (!["all", "visible", "hidden"].includes(status)) {
    const error = new Error("Invalid review status.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (status === "visible") {
    filter.isHidden = { $ne: true };
  } else if (status === "hidden") {
    filter.isHidden = true;
  }

  const skip = (page - 1) * limit;

  const [reviews, totalReviews] = await Promise.all([
    reviewsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),

    reviewsCollection.countDocuments(filter),
  ]);

  const buyerIds = [
    ...new Map(
      reviews.map((review) => [review.buyerId.toString(), review.buyerId]),
    ).values(),
  ];

  const productIds = [
    ...new Map(
      reviews.map((review) => [review.productId.toString(), review.productId]),
    ).values(),
  ];

  const [buyers, products] = await Promise.all([
    usersCollection
      .find({ _id: { $in: buyerIds } }, { projection: { name: 1, email: 1 } })
      .toArray(),

    productsCollection
      .find({ _id: { $in: productIds } }, { projection: { name: 1 } })
      .toArray(),
  ]);

  const buyerMap = new Map(
    buyers.map((buyer) => [buyer._id.toString(), buyer]),
  );

  const productMap = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  const populatedReviews = reviews.map((review) => ({
    ...review,
    buyer: buyerMap.get(review.buyerId.toString()) || null,
    product: productMap.get(review.productId.toString()) || null,
    isHidden: review.isHidden === true,
  }));

  return {
    reviews: populatedReviews,
    pagination: {
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit),
      limit,
    },
  };
};


export const updateReviewVisibility = async (
  reviewId,
  isHidden,
  moderationReason,
  adminId,
) => {
  const reviewsCollection = getDB().collection("reviews");

  if (!ObjectId.isValid(reviewId) || !ObjectId.isValid(adminId)) {
    const error = new Error("Invalid review or admin ID.");
    error.statusCode = 400;
    throw error;
  }

  if (typeof isHidden !== "boolean") {
    const error = new Error("Review visibility must be a boolean.");
    error.statusCode = 400;
    throw error;
  }

  const now = new Date();

  const updateOperation = isHidden
    ? (() => {
        const reason = moderationReason?.trim();

        if (!reason || reason.length < 10 || reason.length > 500) {
          const error = new Error(
            "A moderation reason between 10 and 500 characters is required.",
          );
          error.statusCode = 400;
          throw error;
        }

        return {
          $set: {
            isHidden: true,
            moderationReason: reason,
            moderatedAt: now,
            moderatedBy: new ObjectId(adminId),
            updatedAt: now,
          },
        };
      })()
    : {
        $set: {
          isHidden: false,
          updatedAt: now,
        },
        $unset: {
          moderationReason: "",
          moderatedAt: "",
          moderatedBy: "",
        },
      };

  const result = await reviewsCollection.findOneAndUpdate(
    { _id: new ObjectId(reviewId) },
    updateOperation,
    { returnDocument: "after" },
  );

  if (!result) {
    const error = new Error("Review not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    message: isHidden
      ? "Review hidden successfully."
      : "Review restored successfully.",
    review: result,
  };
};


export const getBuyerReviews = async (buyerId) => {
  const db = getDB();

  const reviewsCollection = db.collection("reviews");
  const productsCollection = db.collection("products");

  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  const reviews = await reviewsCollection
    .find({ buyerId: new ObjectId(buyerId) })
    .sort({ createdAt: -1 })
    .toArray();

  const productIds = [
    ...new Map(
      reviews.map((review) => [review.productId.toString(), review.productId]),
    ).values(),
  ];

  const products = await productsCollection
    .find(
      { _id: { $in: productIds } },
      {
        projection: {
          name: 1,
          thumbnail: 1,
        },
      },
    )
    .toArray();

  const productMap = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  return reviews.map((review) => ({
    ...review,
    product: productMap.get(review.productId.toString()) || null,
  }));
};
