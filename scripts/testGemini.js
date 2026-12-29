import "dotenv/config";
import { generateGeminiContent } from "../src/services/geminiService.js";

const testGemini = async () => {
  try {
    const response = await generateGeminiContent(
      "Reply with exactly: PixelMart service is working!",
    );

    console.log("Gemini response:", response);
  } catch (error) {
    console.error("Gemini test failed:", error.message);
  }
};

testGemini();
