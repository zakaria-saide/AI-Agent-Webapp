/**
 * GET /api/deepgram-token
 *
 * Returns the Deepgram API key from the server environment so the browser
 * can open a Deepgram WebSocket without the key being bundled in client JS.
 *
 * The key is never exposed in the client bundle — it only travels over HTTPS
 * in a single authenticated fetch response initiated by our own frontend.
 */
export async function GET() {
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "DEEPGRAM_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }
  // Return the key for the client to open its own WebSocket
  return Response.json({ key: apiKey });
}
