import { executeAgent } from "@/lib/agent/executor";

export async function POST(req: Request) {
  // Trigger HMR
  console.log("Chat Request Received");

  try {
    const { messages } = await req.json();
    
    // We stream the multi-step agent loop back to the client
    return await executeAgent(messages);
  } catch (error) {
    console.error("API Route Error:", error);
    const errMsg = error instanceof Error ? error.message : String(error);
    const errStack = error instanceof Error ? error.stack : undefined;
    return new Response(JSON.stringify({ error: "Failed to process chat workflow.", details: errMsg, stack: errStack }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

