import { GoogleGenAI } from "@google/genai";

let geminiClient;

const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return geminiClient;
};

export const generateGeminiContent = async (prompt) => {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("A valid prompt is required");
  }

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    contents: prompt,
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response");
  }

  return response.text;
};
