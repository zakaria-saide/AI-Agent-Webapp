import { google } from "@ai-sdk/google";
import { convertToModelMessages, streamText } from "ai";

const model = google("gemini-2.5-flash");

const systemPrompt =
  "You are Mowajih, an expert academic orientation guide for Moroccan students. You provide clear, helpful advice about schools like ENSA, ENSAM, EST, and FST. Currently, you are in 'Test Mode'—keep responses brief and friendly.";

export async function POST(req: Request) {
  const { messages } = await req.json();
  const modelMessages = await convertToModelMessages(messages);

  const result = streamText({
    model,
    system: systemPrompt,
    messages: modelMessages,
  });

  return result.toUIMessageStreamResponse();
}
