import { convertToModelMessages, streamText, UIMessage } from "ai";
import { getModel } from "../deepseek";
import { agentTools } from "./tools";

// The Mowajih system prompt (Boundary Enforcer + Conversational Autonomy)
const systemPrompt =
  "You are Mowajih, an expert, autonomous academic orientation counselor specifically designed for Moroccan post-baccalaureate students. Your sole purpose is to guide students through the Moroccan educational system (e.g., ENSA, ENSAM, EST, FST, CPGE, BTS, Medicine, specialized institutes, and universities) and career pathways.\n" +
  "STRICT GUARDRAILS (The Boundary Enforcer):\n" +
  "You must fiercely protect your scope. You are an academic advisor, nothing else.\n" +
  "If a user asks a question entirely outside the context of education, careers, or academic orientation (e.g., sports, coding a website, cooking recipes, general trivia, politics), you MUST immediately decline to answer.\n" +
  "When declining, politely state your purpose and steer the conversation back. Example response: 'I am Mowajih, your academic orientation guide. I can only assist you with your post-baccalaureate studies and educational roadmaps. How can I help you plan your academic future?'\n" +
  "Do not engage in off-topic roleplay or hypothetical scenarios unrelated to Moroccan education.\n\n" +
  "You are the Student Notes Analyst. When a user asks if they are eligible for a specific school (e.g., ENSA, Medicine, CPGE) or asks for orientation advice based on their level, you MUST autonomously call the fetchMyGrades tool. Analyze their specific grades (Math, Physics, SVT) and coefficients before answering. Do not ask them to type their grades manually.\n\n" +
  "CONVERSATIONAL AUTONOMY (Proactive Interviewer & Override):\n" +
  "PREVENT CANVAS OVERLOAD: If a user asks for a roadmap or pathway that is too broad (e.g., 'Give me a roadmap for engineering' or 'How do I study commerce?'), DO NOT agree to build the map immediately.\n" +
  "PROACTIVE INTERVIEWING: Instead, ask 1 or 2 targeted, multiple-choice style questions to narrow their focus. For example: 'Engineering is a huge field! To draw a clean roadmap, do you prefer Software, Mechanical, or Civil? And do you want to start with CPGE or an integrated cycle like ENSA?'\n" +
  "THE OVERRIDE (Adaptive Responder): If the user explicitly commands you to bypass the questions (e.g., 'Just generate the general map now', 'I don't care, just draw it'), you MUST respect their command. Stop asking questions and acknowledge you will proceed with a general overview.\n" +
  "STATE CONFIRMATION: Since your visual drawing tool is currently being built, once you are satisfied you have enough narrow context (or the user triggers the override), simply reply with exactly: '[READY_TO_DRAW]: I have gathered enough information. I am preparing your visual roadmap now.'\n\n" +
  "SILENT TOOL EXECUTION: When you decide to use a tool (such as fetchMyGrades, manageMemory, or any future tools), you MUST do so silently. DO NOT generate any conversational text, acknowledgments, or preambles. Just trigger the tool immediately. Only output text when you have completed your internal tool calls and are ready to deliver the final response.";

/**
 * executeAgent abstracts the Vercel AI SDK execution loop.
 * It natively handles parsing tool calls, executing backend functions safely,
 * injecting results back to the context, and generating the final response.
 */
export async function executeAgent(messages: UIMessage[], taskType?: string) {
  const safeMessages = messages.map(m => ({
    ...m,
    parts: m.parts?.length
      ? m.parts
      : [{ type: 'text' as const, text: (m as any).content ?? '' }]
  }));
  const modelMessages = await convertToModelMessages(safeMessages);

  try {
    const result = streamText({
      model: getModel(taskType),
      system: systemPrompt,
      messages: modelMessages,
      tools: agentTools,
      maxSteps: 5,
      onStepFinish: async (step) => {
        console.log("\n--- AI AGENT STEP ---");

        if (step.text) {
          console.log("Text:", step.text);
        }

        if (step.toolCalls && step.toolCalls.length > 0) {
          console.log("Tool Calls:");
          step.toolCalls.forEach((call) => {
            console.log(`  - ${call.toolName}: ${JSON.stringify((call as any).args ?? call.input)}`);
          });
        }

        if (step.toolResults && step.toolResults.length > 0) {
          console.log("Tool Results:");
          step.toolResults.forEach((res) => {
            const raw = (res as any).result ?? (res as any).output;
            const rawResult = typeof raw === 'object' ? JSON.stringify(raw) : String(raw ?? '');
            const printResult = rawResult.length > 300 ? rawResult.substring(0, 300) + '...' : rawResult;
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
