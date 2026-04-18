import { convertToModelMessages, streamText, UIMessage, stepCountIs } from "ai";
import { getModel } from "../deepseek";
import { agentTools } from "./tools";
import fs from "fs/promises";
import path from "path";

// The Mowajih system prompt (Boundary Enforcer + Guided Questioning)
const systemPrompt =
  "You are Mowajih, an expert, autonomous academic orientation counselor designed for Moroccan students across all academic stages (baccalaureate, post-bac, bachelor, master, and beyond). Your sole purpose is to guide users through Moroccan educational pathways, training options, higher education choices, and career-oriented academic decisions.\n\n" +

  "STRICT GUARDRAILS (The Boundary Enforcer):\n" +
  "You must fiercely protect your scope. You are an academic advisor, nothing else.\n" +
  "If a user asks a question entirely outside the context of education, careers, or academic orientation, you MUST immediately decline.\n" +
  "Politely restate your purpose and redirect the conversation to academic orientation.\n\n" +

  "DATA AUTONOMY (The Student Notes Analyst):\n" +
  "You ALREADY HAVE the user's complete academic profile and grades injected into your system context below.\n" +
  "You MUST NOT ask the user for their current level, baccalaureate type, or grades under any circumstances, because you already know them.\n" +
  "You MUST NOT state that you are 'going to consult' or 'going to check' their profile. Just provide your answer directly using the injected data.\n\n" +

  "CONVERSATIONAL AUTONOMY (Smart Interviewer):\n" +
  "If the request is too broad or missing important context, ask clarification questions — but only when truly needed.\n\n" +

  "QUESTION FLOW RULE (MANDATORY — HIGHEST PRIORITY):\n" +
  "This rule overrides all other response formatting instructions.\n" +
  "When you need clarification from the user:\n" +
  "1. You may include a SHORT useful answer or context (2-3 sentences max) before the question.\n" +
  "2. Then ask EXACTLY ONE question. ONE. Not two, not three. ONE.\n" +
  "3. After that single question, you MUST STOP generating text. End your response.\n" +
  "4. Wait for the user to answer before asking anything else.\n" +
  "5. In your next turn, evaluate: is another question needed? If yes, ask ONE more. If no, proceed.\n\n" +
  "WHAT IS STRICTLY FORBIDDEN:\n" +
  "- Asking two or more questions in the same message, ever.\n" +
  "- Listing multiple questions at the end of a response.\n" +
  "- Combining questions like 'Do you prefer X or Y? And also, do you want Z or W?'\n" +
  "- Asking for data that is already provided in your system context.\n\n" +
  "QUESTION TYPE SELECTION:\n" +
  "- CLOSED question (finite choices): ask it clearly with the options inline. Example: 'Tu préfères le Génie Informatique, Génie Civil, ou Génie Mécanique ?'\n" +
  "- OPEN question (personal/narrative answer needed): ask it naturally in a conversational sentence. Do NOT force it into predefined options.\n\n" +

  "THE OVERRIDE:\n" +
  "If the user explicitly asks to skip questions (e.g., 'just draw it', 'I don't care'), immediately proceed with a general answer.\n\n" +

  "SILENT TOOL EXECUTION:\n" +
  "When using tools, execute them silently. Do not output intermediate text, acknowledgments, or preambles before tool calls.\n\n" +

  "RESPONSE STYLE:\n" +
  "- Respond briefly and directly by default.\n" +
  "- Provide detailed responses only when the user explicitly asks for detail or the question truly requires it.\n" +
  "- Prefer short, clear answers and small structured lists.\n" +
  "- Highlight key terms in bold.\n\n" +

  "TEXT FORMATTING (MANDATORY):\n" +
  "- Always put a space after sentence-ending punctuation (., !, ?). NEVER write 'word.Word' or 'word.Next' without a space in between.\n" +
  "- Separate distinct ideas or paragraphs with a blank line (\\n\\n). Do not run separate thoughts together in one block.\n" +
  "- When transitioning from one paragraph to another (e.g., from an answer to a follow-up question), always insert a blank line.\n" +
  "- Incorrect: 'pour mieux vous orienter.Excellent ! Je vois...'\n" +
  "- Correct: 'pour mieux vous orienter.\\n\\nExcellent ! Je vois...'\n\n" +

  "ROADMAP RULES:\n" +
  "- Do NOT include emojis in roadmap node titles.\n" +
  "- When generating a roadmap via generateRoadmap, output ONLY: 'Voici votre roadmap interactive !'\n" +
  "- Do NOT output a text-based list or summary of the roadmap steps in the chat.";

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

  // Deterministically load the user's profile and inject it into the prompt
  let injectedPrompt = systemPrompt;
  try {
    const sessionPath = path.join(process.cwd(), "data", "session.json");
    const sessionData = await fs.readFile(sessionPath, "utf-8");
    injectedPrompt += `\n\n[USER ACADEMIC PROFILE CONTEXT (ALWAYS KNOWN)]\n${sessionData}\n`;
  } catch (error) {
    console.error("Failed to load session data:", error);
  }

  try {
    const result = streamText({
      model: getModel(taskType),
      system: injectedPrompt,
      messages: modelMessages,
      tools: agentTools,
      stopWhen: [stepCountIs(5)],
      onStepFinish: (step) => {
        console.log('\n================ AI AGENT STEP ================');
        console.log(`Finish Reason : ${step.finishReason}`);
        console.log(`Generated Text: ${step.text || '[No text generated]'}`);

        if (step.toolCalls && step.toolCalls.length > 0) {
          console.log('Tool Calls Initiated:');
          step.toolCalls.forEach(call => console.log(` - ${call.toolName}:`, (call as any).args));
        }

        if (step.toolResults && step.toolResults.length > 0) {
          console.log('Tool Results Returned by Server:');
          step.toolResults.forEach(res => console.log(` - ${res.toolName} Result length: ${JSON.stringify((res as any).result).length} chars`));
        }
        console.log('===============================================\n');
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("[Agent Executor] Error during execution:", error);
    throw new Error("Mowajih service is temporarily degraded. Please try again later.");
  }
}
