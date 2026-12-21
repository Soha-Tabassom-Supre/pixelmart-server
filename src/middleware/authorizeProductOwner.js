import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const authorizeProductOwner = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const productsCollection = getDB().collection("products");

    const product = await productsCollection.findOne({
      _id: new ObjectId(id),
      sellerId: new ObjectId(req.user.id),
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    req.product = product;

    next();
  } catch (error) {
    next(error);
  }
};
