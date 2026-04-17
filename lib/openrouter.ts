import { createOpenAI } from "@ai-sdk/openai";

// Required headers for OpenRouter API integration
export const openRouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  headers: {
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    "X-Title": "Mowajih",
  },
  compatibility: "compatible",
});

/**
 * Returns the correct model representation based on the designated agent workflow.
 * Defaults to the free OpenRouter tier for sandbox development.
 */
export function getModel(taskType?: string) {
  // Use Llama 3.3 70B Instruct, which handles tool-calling very well and is actively maintained on the Free Tier
  let modelName = "meta-llama/llama-3.3-70b-instruct:free";

  if (taskType === "roadmap_architect") {
    modelName = "meta-llama/llama-3.3-70b-instruct:free"; 
  }

  return openRouter.chat(modelName);
}
