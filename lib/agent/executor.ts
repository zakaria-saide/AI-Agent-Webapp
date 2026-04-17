import { convertToModelMessages, streamText, Message } from "ai";
import { getModel } from "../openrouter";
import { agentTools } from "./tools";

// The existing Boundary Enforcer prompt
const systemPrompt =
  "You are Mowajih, an expert, autonomous academic orientation counselor specifically designed for Moroccan post-baccalaureate students. Your sole purpose is to guide students through the Moroccan educational system (e.g., ENSA, ENSAM, EST, FST, CPGE, BTS, Medicine, specialized institutes, and universities) and career pathways.\n" +
  "STRICT GUARDRAILS (The Boundary Enforcer):\n" +
  "You must fiercely protect your scope. You are an academic advisor, nothing else.\n" +
  "If a user asks a question entirely outside the context of education, careers, or academic orientation (e.g., sports, coding a website, cooking recipes, general trivia, politics), you MUST immediately decline to answer.\n" +
  "When declining, politely state your purpose and steer the conversation back. Example response: 'I am Mowajih, your academic orientation guide. I can only assist you with your post-baccalaureate studies and educational roadmaps. How can I help you plan your academic future?'\n" +
  "Do not engage in off-topic roleplay or hypothetical scenarios unrelated to Moroccan education.\n\n" +
  "You are the Student Notes Analyst. When a user asks if they are eligible for a specific school (e.g., ENSA, Medicine, CPGE) or asks for orientation advice based on their level, you MUST autonomously call the fetchMyGrades tool. Analyze their specific grades (Math, Physics, SVT) and coefficients before answering. Do not ask them to type their grades manually.";

/**
 * executeAgent abstracts the Vercel AI SDK execution loop.
 * It natively handles parsing tool calls, executing backend functions safely,
 * injecting results back to the context, and generating the final response.
 */
export async function executeAgent(messages: Message[], taskType?: string) {
  const modelMessages = await convertToModelMessages(messages);

  try {
    const result = streamText({
      model: getModel(taskType),
      system: systemPrompt,
      messages: modelMessages,
      tools: agentTools,
      maxSteps: 5, // Triggers autonomous multi-step execution loop
      onStepFinish: async (step) => {
        console.log("\n--- AI AGENT STEP ---");
        
        if (step.text) {
          console.log("Text:", step.text);
        }
        
        if (step.toolCalls && step.toolCalls.length > 0) {
          console.log("Tool Calls:");
          step.toolCalls.forEach((call) => {
            console.log(`  - ${call.toolName}: ${JSON.stringify(call.args)}`);
          });
        }
        
        if (step.toolResults && step.toolResults.length > 0) {
          console.log("Tool Results:");
          step.toolResults.forEach((res) => {
            const rawResult = typeof res.result === 'object' 
              ? JSON.stringify(res.result) 
              : String(res.result);
              
            // Truncate long results for clean terminal logging
            const printResult = rawResult.length > 300 
              ? rawResult.substring(0, 300) + '...' 
              : rawResult;

            console.log(`  - ${res.toolName}:`, printResult);
          });
        }
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[Agent Executor] Error during execution:", error);
    throw new Error("Mowajih service is temporarily degraded. Please try again later.");
  }
}
