import { executeAgent } from "@/lib/agent/executor";

export async function POST(req: Request) {
  console.log("Chat Request Received");

  try {
    const { messages } = await req.json();
    
    // We stream the multi-step agent loop back to the client
    return await executeAgent(messages);
  } catch (error) {
    console.error("API Route Error:", error);
    return new Response(JSON.stringify({ error: "Failed to process chat workflow." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

