import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const createProduct = async (productData, sellerId) => {
  const db = getDB();

  const categoriesCollection = db.collection("categories");
  const productsCollection = db.collection("products");

  
const category = await categoriesCollection.findOne({
  _id: new ObjectId(productData.categoryId),
  status: "active",
});

if (!category) {
  const error = new Error("Invalid or inactive category.");
  error.statusCode = 400;
  throw error;
}

const newProduct = {
  ...productData,

  categoryId: new ObjectId(productData.categoryId),
  sellerId: new ObjectId(sellerId),

  status: "pending",

  createdAt: new Date(),
  updatedAt: new Date(),
};

const result = await productsCollection.insertOne(newProduct);

return {
  ...newProduct,
  _id: result.insertedId,
};

};
