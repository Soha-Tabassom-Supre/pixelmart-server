import { MongoClient } from "mongodb";

let client;
let db;

export const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.DB_NAME;

    if (!uri || !dbName) {
      throw new Error("MONGODB_URI or DB_NAME is missing");
    }

    client = new MongoClient(uri);

    await client.connect();

    db = client.db(dbName);

    await db.command({ ping: 1 });

  
    await db
      .collection("categories")
      .createIndex(
        { nameKey: 1 },
        { unique: true, name: "unique_category_name" },
      );

      await db
        .collection("carts")
        .createIndex({ userId: 1 }, { unique: true, name: "unique_user_cart" });
        
    console.log(`MongoDB connected: ${dbName}`);

    return db;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

export const getDB = () => {
  if (!db) {
    throw new Error("Database is not initialized. Call connectDB first.");
  }

  return db;
};

export const getMongoClient = () => {
  if (!client) {
    throw new Error("MongoDB client is not initialized.");
  }

  return client;
};

export const closeDB = async () => {
  if (client) {
    await client.close();
    client = undefined;
    db = undefined;
    console.log("MongoDB connection closed");
  }
};
