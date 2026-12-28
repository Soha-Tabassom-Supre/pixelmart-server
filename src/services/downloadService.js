import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";
import { createSignedFileUrl } from "./storageService.js";

const PRIVATE_BUCKET = "pixelmart-private-products";

export const getProductDownloadUrl = async (buyerId, productId) => {
  if (!ObjectId.isValid(buyerId) || !ObjectId.isValid(productId)) {
    const error = new Error("Invalid buyer or product ID.");
    error.statusCode = 400;
    throw error;
  }

  const db = getDB();

  const ordersCollection = db.collection("orders");
  const productsCollection = db.collection("products");
  const downloadHistoryCollection = db.collection("downloadHistory");

  const buyerObjectId = new ObjectId(buyerId);
  const productObjectId = new ObjectId(productId);


  const order = await ordersCollection.findOne({
    buyerId: buyerObjectId,
    paymentStatus: "paid",
    orderStatus: "completed",
    "items.productId": productObjectId,
  });

  if (!order) {
    const error = new Error(
      "You do not have permission to download this product.",
    );
    error.statusCode = 403;
    throw error;
  }


  const product = await productsCollection.findOne({
    _id: productObjectId
  });

  if (!product?.digitalFile?.path) {
    const error = new Error("Digital product file not found.");
    error.statusCode = 404;
    throw error;
  }


  const signedUrl = await createSignedFileUrl(
    PRIVATE_BUCKET,
    product.digitalFile.path,
    60,
  );


  await downloadHistoryCollection.insertOne({
    buyerId: buyerObjectId,
    productId: productObjectId,
    orderId: order._id,
    downloadedAt: new Date(),
  });

  return {
    productId: product._id,
    downloadUrl: signedUrl,
    expiresIn: 60,
  };
};


export const getBuyerDownloadHistory = async (buyerId) => {
  if (!ObjectId.isValid(buyerId)) {
    const error = new Error("Invalid buyer ID.");
    error.statusCode = 400;
    throw error;
  }

  const history = await getDB()
    .collection("downloadHistory")
    .aggregate([
      {
        $match: {
          buyerId: new ObjectId(buyerId),
        },
      },
      {
        $sort: {
          downloadedAt: -1,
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
      {
        $unwind: {
          path: "$product",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          productId: 1,
          orderId: 1,
          downloadedAt: 1,
          productName: {
            $ifNull: ["$product.name", "Deleted Product"],
          },
          thumbnail: "$product.thumbnail",
        },
      },
    ])
    .toArray();

  return history;
};

