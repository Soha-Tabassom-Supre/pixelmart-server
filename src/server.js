import "dotenv/config";
import app from "./app.js";
import { connectDB, closeDB } from "./config/database.js";
import { createIndexes } from "./config/indexes.js";
import { initializeCollections } from "./config/collections.js";

const PORT = process.env.PORT || 5000;
await connectDB();
await initializeCollections();
await createIndexes();

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`PixelMart server running on port ${PORT}`);
    });

    const shutdown = async () => {
      console.log("Shutting down server...");

      server.close(async () => {
        await closeDB();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
