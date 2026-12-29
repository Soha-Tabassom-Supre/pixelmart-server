import "dotenv/config";

import { connectDB, closeDB } from "../src/config/database.js";
import { generateProductRecommendations } from "../src/services/recommendationService.js";

const testRecommendations = async () => {
  try {
    await connectDB();

    const recommendations = await generateProductRecommendations(
      "I need a dashboard UI kit under 20 BDT",
    );

    console.log("Recommendations:", JSON.stringify(recommendations, null, 2));
  } catch (error) {
    console.error("Recommendation test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
};

testRecommendations();
