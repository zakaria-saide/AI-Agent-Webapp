"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * useDeepgramTranscription — Production-grade Deepgram STT hook.
 *
 * Architecture:
 *  - API key is fetched server-side via /api/deepgram-token (never in client bundle)
 *  - WebSocket auth uses the subprotocol approach ["token", key] — the ONLY
 *    browser-safe method (browsers cannot send Authorization headers on WS)
 *  - Audio context sample rate is detected at runtime (Chrome ≠ 16 kHz on all
 *    devices) and communicated to Deepgram dynamically to avoid PCM mismatch
 */
export function useDeepgramTranscription() {
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const dgSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const reset = useCallback(() => {
    setFinalText("");
    setInterimText("");
  }, []);

  const stopTranscription = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (dgSourceRef.current) {
      dgSourceRef.current.disconnect();
      dgSourceRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "CloseStream" }));
      }
      wsRef.current.close();
      wsRef.current = null;
    }
    setInterimText("");
  }, []);

  const startTranscription = useCallback(async (stream: MediaStream) => {
    // ── Step 1: Detect the real AudioContext sample rate BEFORE connecting ────
    // Chrome ignores {sampleRate: 16000} on most hardware and creates a 44100
    // or 48000 Hz context. If we hard-code 16000 in the Deepgram URL but send
    // 48000 Hz PCM, Deepgram decodes garbage. We detect the actual rate first.
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;

    // Create the context without a target sample rate — use whatever the OS gives
    const audioCtx = new AudioContextCtor();
    audioCtxRef.current = audioCtx;
    const actualSampleRate = audioCtx.sampleRate; // 44100 or 48000 in practice

    console.log(`[Deepgram] Detected AudioContext sample rate: ${actualSampleRate} Hz`);

    // ── Step 2: Fetch API key securely from our Next.js server route ──────────
    let apiKey: string;
    try {
      const res = await fetch("/api/deepgram-token");
      if (!res.ok) throw new Error(`Token endpoint returned HTTP ${res.status}`);
      const data = await res.json();
      if (!data.key) throw new Error(data.error ?? "Server returned no key");
      // Guard: catch the placeholder left by developers
      if (data.key === "your_deepgram_api_key_here" || data.key.length < 20) {
        throw new Error(
          "DEEPGRAM_API_KEY is still a placeholder. Set a real key in .env.local"
        );
      }
      apiKey = data.key;
    } catch (err) {
      console.error("[Deepgram] ✗ Could not fetch API token:", err);
      audioCtx.close();
      audioCtxRef.current = null;
      return;
    }

    // ── Step 3: Build WebSocket URL with correct audio params ─────────────────
    // We do NOT include the token here — auth goes via subprotocol (see below).
    // sample_rate must match actualSampleRate so Deepgram decodes PCM correctly.
    const params = new URLSearchParams({
      model: "nova-2-general",   // best multilingual model
      language: "fr",            // primary: French (Moroccan school language)
      interim_results: "true",   // live word-by-word updates
      endpointing: "500",        // ms of silence → commit segment as speech_final
      punctuate: "true",
      smart_format: "true",
      encoding: "linear16",      // raw signed 16-bit PCM
      sample_rate: String(actualSampleRate), // ← actual device rate, not a guess
      channels: "1",
    });

    const wsUrl = `wss://api.deepgram.com/v1/listen?${params.toString()}`;

    // ── Step 4: Open WebSocket with subprotocol auth ───────────────────────────
    // The ONLY way to authenticate a browser WebSocket without custom headers.
    // Browsers cannot set Authorization headers on WS connections.
    // Deepgram explicitly documents this subprotocol approach for browsers.
    console.log("[Deepgram] Opening WebSocket (subprotocol auth)…");
    const ws = new WebSocket(wsUrl, ["token", apiKey]);
    wsRef.current = ws;
    ws.binaryType = "arraybuffer";

    ws.onopen = () => {
      console.log("[Deepgram] ✓ WebSocket connected");

      // ── Step 5: Wire the MediaStream → ScriptProcessor → WebSocket ─────────
      const srcNode = audioCtx.createMediaStreamSource(stream);
      dgSourceRef.current = srcNode;

      // ScriptProcessor is deprecated but still the only cross-browser way to
      // get raw PCM without SharedArrayBuffer (which requires COOP headers).
      // 4096 samples @ 48 kHz ≈ 85 ms latency — good enough for real-time STT.
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
        const float32 = e.inputBuffer.getChannelData(0);
        // Convert Float32 [-1, 1] → Int16 PCM
        const int16 = new Int16Array(float32.length);
        for (let i = 0; i < float32.length; i++) {
          const s = Math.max(-1, Math.min(1, float32[i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        ws.send(int16.buffer);
      };

      srcNode.connect(processor);
      // Must connect to destination — otherwise Chrome silently suspends the
      // ScriptProcessor after a few seconds (audio pipeline optimisation).
      processor.connect(audioCtx.destination);
    };

    // ── Step 6: Handle transcript events ──────────────────────────────────────
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string);

        if (msg.type === "Metadata") {
          console.log("[Deepgram] Metadata received:", JSON.stringify(msg));
          return;
        }
        if (msg.type !== "Results") return;

        const channel = msg.channel?.alternatives?.[0];
        if (!channel) return;

        const transcript: string = channel.transcript ?? "";
        const isFinal: boolean = msg.is_final ?? false;
        const speechFinal: boolean = msg.speech_final ?? false;

        if (!transcript.trim()) return;

        if (isFinal && speechFinal) {
          setFinalText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setInterimText("");
        } else {
          setInterimText(transcript);
        }
      } catch {
        // Ignore non-JSON keep-alive frames
      }
    };

    // ── Step 7: Diagnostic error/close handlers ────────────────────────────────
    ws.onerror = () => {
      // Browsers deliberately hide WS error details for security reasons.
      // The close event fires immediately after and carries the real code/reason.
      console.error("[Deepgram] WebSocket error (details in close event below)");
    };

    ws.onclose = (ev) => {
      const msg = ev.reason
        ? `code=${ev.code} reason="${ev.reason}"`
        : `code=${ev.code} (no reason)`;
      if (ev.code === 1000 || ev.code === 1001) {
        console.log(`[Deepgram] WebSocket closed cleanly — ${msg}`);
      } else {
        console.error(`[Deepgram] WebSocket closed with error — ${msg}`);
        if (ev.code === 1008) console.error("  → HTTP 403: API key is invalid or revoked");
        if (ev.code === 1011) console.error("  → HTTP 500: Deepgram internal error");
      }
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopTranscription();
  }, [stopTranscription]);

  return { startTranscription, stopTranscription, interimText, finalText, reset };
}
