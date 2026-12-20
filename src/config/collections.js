import { getDB } from "./database.js";

const COLLECTIONS = [
  "users",
  "products",
  "categories",
  "orders",
  "payments",
  "reviews",
];

export const initializeCollections = async () => {
  const db = getDB();

  const existingCollections = await db
    .listCollections({}, { nameOnly: true })
    .toArray();

  const existingNames = existingCollections.map(
    (collection) => collection.name,
  );

  for (const name of COLLECTIONS) {
    if (!existingNames.includes(name)) {
      await db.createCollection(name);
      console.log(`Created collection: ${name}`);
    }
  }

  console.log("PixelMart collections initialized.");
};
