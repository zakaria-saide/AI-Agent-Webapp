import { createDeepSeek } from '@ai-sdk/deepseek';

export const deepseek = createDeepSeek({
  baseURL: "https://api.deepseek.com/v1",
  apiKey: process.env.DEEPSEEK_API_KEY,
  fetch: async (url, options) => {
    if (options && options.body) {
      try {
        const body = JSON.parse(options.body as string);
        if (body.tools) {
          body.tools.forEach((t: any) => {
            if (t.function && t.function.parameters) {
              t.function.parameters.type = "object";
            }
          });
        }
        options.body = JSON.stringify(body);
      } catch (e) {
        // ignore parse errors
      }
    }
    return fetch(url, options);
  }
});

/**
 * Returns the DeepSeek chat model (non-reasoning)
 * This ensures fast, direct responses without hidden reasoning traces.
 */
export function getModel(taskType?: string) {
  // Always use deepseek-chat for all task types
  return deepseek("deepseek-chat");
}
