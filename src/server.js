import "dotenv/config";

import app, { configureAuthRoutes } from "./app.js";
import { connectDB, closeDB } from "./config/database.js";
import { initializeCollections } from "./config/collections.js";
import { createIndexes } from "./config/indexes.js";
import { createAuth } from "./config/auth.js";
import { testSupabaseConnection } from "./config/supabase.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
  
    await connectDB();

    
    await initializeCollections();
    await createIndexes();

    
    const auth = createAuth();
    configureAuthRoutes(auth);

    await testSupabaseConnection();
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
    console.error("Server startup failed:", error);
    await closeDB();
    process.exit(1);
  }
};

startServer();
