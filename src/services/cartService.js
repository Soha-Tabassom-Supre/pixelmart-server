import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const addToCart = async (userId, productId, quantity) => {
  const cartsCollection = getDB().collection("carts");
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const product = await productsCollection.findOne({
    _id: new ObjectId(productId),
    status: "approved",
  });

  if (!product) {
    const error = new Error("Product not found or not available.");
    error.statusCode = 404;
    throw error;
  }
  const cart = await cartsCollection.findOne({
    userId: new ObjectId(userId),
  });

  const existingItem = cart
    ? cart.items.find((item) => item.productId.equals(new ObjectId(productId)))
    : null;

  if (existingItem) {
    await cartsCollection.updateOne(
      {
        _id: cart._id,
        "items.productId": new ObjectId(productId),
      },
      {
        $inc: {
          "items.$.quantity": quantity,
        },
        $set: {
          updatedAt: new Date(),
        },
      },
    );

    return {
      message: "Cart quantity updated successfully.",
    };
  }

  if (cart) {
    await cartsCollection.updateOne(
      { _id: cart._id },
      {
        $push: {
          items: {
            productId: new ObjectId(productId),
            quantity,
            addedAt: new Date(),
          },
        },
        $set: {
          updatedAt: new Date(),
        },
      },
    );

    return {
      message: "Product added to cart successfully.",
    };
  }

  const newCart = {
    userId: new ObjectId(userId),
    items: [
      {
        productId: new ObjectId(productId),
        quantity,
        addedAt: new Date(),
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await cartsCollection.insertOne(newCart);

  return {
    message: "Product added to cart successfully.",
  };
};


export const getCart = async (userId) => {
  const cartsCollection = getDB().collection("carts");
  const productsCollection = getDB().collection("products");

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  const cart = await cartsCollection.findOne({
    userId: new ObjectId(userId),
  });

  if (!cart) {
    return {
      items: [],
      totalAmount: 0,
    };
  }

  const productIds = cart.items.map((item) => item.productId);

  const products = await productsCollection
    .find({
      _id: { $in: productIds },
    })
    .toArray();

  let totalAmount = 0;

  const items = cart.items.map((cartItem) => {
    const product = products.find((product) =>
      product._id.equals(cartItem.productId),
    );

    if (!product || product.status !== "approved") {
      return {
        productId: cartItem.productId,
        quantity: cartItem.quantity,
        addedAt: cartItem.addedAt,
        product: product || null,
        available: false,
        subtotal: 0,
      };
    }

    const unitPrice =
      product.discountPrice != null &&
      product.discountPrice < product.regularPrice
        ? product.discountPrice
        : product.regularPrice;

    const subtotal = unitPrice * cartItem.quantity;

    totalAmount += subtotal;

    return {
      productId: cartItem.productId,
      quantity: cartItem.quantity,
      addedAt: cartItem.addedAt,
      product: {
        _id: product._id,
        name: product.name,
        thumbnail: product.thumbnail,
        regularPrice: product.regularPrice,
        discountPrice: product.discountPrice,
      },
      unitPrice,
      subtotal,
      available: true,
    };
  });

  return {
    items,
    totalAmount,
  };
};

export const updateCartItemQuantity = async (userId, productId, quantity) => {
  const cartsCollection = getDB().collection("carts");

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    const error = new Error("Quantity must be a positive integer.");
    error.statusCode = 400;
    throw error;
  }

  const cart = await cartsCollection.findOne({
    userId: new ObjectId(userId),
    "items.productId": new ObjectId(productId),
  });

  if (!cart) {
    const error = new Error("Cart or product not found.");
    error.statusCode = 404;
    throw error;
  }

  await cartsCollection.updateOne(
    {
      _id: cart._id,
      "items.productId": new ObjectId(productId),
    },
    {
      $set: {
        "items.$.quantity": quantity,
        updatedAt: new Date(),
      },
    },
  );

  return {
    message: "Cart item quantity updated successfully.",
  };
};

export const removeCartItem = async (userId, productId) => {
  const cartsCollection = getDB().collection("carts");

  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

  if (!ObjectId.isValid(productId)) {
    const error = new Error("Invalid product ID.");
    error.statusCode = 400;
    throw error;
  }

  const cart = await cartsCollection.findOne({
    userId: new ObjectId(userId),
    "items.productId": new ObjectId(productId),
  });

  if (!cart) {
    const error = new Error("Cart or product not found.");
    error.statusCode = 404;
    throw error;
  }

  await cartsCollection.updateOne(
    {
      _id: cart._id,
    },
    {
      $pull: {
        items: {
          productId: new ObjectId(productId),
        },
      },
      $set: {
        updatedAt: new Date(),
      },
    },
  );

  return {
    message: "Product removed from cart successfully.",
  };
};

export const clearCart = async (userId) => {
  const cartsCollection = getDB().collection("carts");


  if (!ObjectId.isValid(userId)) {
    const error = new Error("Invalid user ID.");
    error.statusCode = 400;
    throw error;
  }

 
  const cart = await cartsCollection.findOne({
    userId: new ObjectId(userId),
  });

  if (!cart) {
    const error = new Error("Cart not found.");
    error.statusCode = 404;
    throw error;
  }


  await cartsCollection.updateOne(
    {
      _id: cart._id,
    },
    {
      $set: {
        items: [],
        updatedAt: new Date(),
      },
    },
  );

  return {
    message: "Cart cleared successfully.",
  };
};