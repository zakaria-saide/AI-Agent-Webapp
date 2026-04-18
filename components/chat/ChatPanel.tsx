"use client";

import { Mic, MicOff, Send } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { useChat } from "@ai-sdk/react";
import { getToolName } from "ai";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { useDeepgramTranscription } from "@/hooks/useDeepgramTranscription";

import { RoadmapData } from "@/types/mowajih";

import { Message } from "ai";

interface ChatPanelProps {
  chatId?: string;
  initialMessages?: Message[];
  onOpenRoadmap: () => void;
  onRoadmapGenerating?: () => void;
  onRoadmapGenerated?: (data: RoadmapData) => void;
}

// Dictionary: maps tool name → human-readable loading label
const toolStatusText: Record<string, string> = {
  fetchMyGrades: "Analyzing Massar academic records...",
  manageMemory: "Updating user preferences...",
  generateRoadmap: "Plotting academic pathways...",
  getStudentProfile: "Loading student profile...",
  searchWeb: "Searching live academic data...",
};

/**
 * Safety net: fixes missing spaces after sentence-ending punctuation.
 * Catches patterns like "mot.Mot" or "phrase!Nouvelle" that the model
 * occasionally emits when transitioning between paragraphs mid-stream.
 * Only adds a space — never changes words or meaning.
 */
function normalizeText(text: string): string {
  // Insert a space between sentence-ending punctuation and the next uppercase
  // letter (Latin + accented chars like É, À, etc.) when no space exists.
  return text.replace(/([.!?])([A-ZÀ-ÖØ-öø-ÿÀ-ÖØ-Þ])/g, "$1 $2");
}

/**
 * Extracts closed options from the last sentence of the assistant's message.
 * Supports inline lists separated by commas and 'ou'.
 */
function extractClosedOptions(text: string): string[] | null {
  if (!text) return null;
  const lastSentenceMatch = text.match(/([^.!?\n]+)\?\s*$/);
  if (!lastSentenceMatch) return null;

  let sentence = lastSentenceMatch[1].trim();

  if (sentence.includes(":")) {
    sentence = sentence.substring(sentence.lastIndexOf(":") + 1).trim();
  }

  sentence = sentence.replace(/\*\*|__/g, "");

  if (sentence.includes(",") || /\bou\b/i.test(sentence)) {
    const tokens = sentence.split(/\s*,\s*|\s+\bou\b\s+/i);
    const options = tokens
      .map(t => t.trim().replace(/^[-•]\s*/, ''))
      .filter(t => t.length > 0 && t.length < 60);

    if (options.length >= 2) {
      if (!text.match(/:\s*([^.!?\n]+)\?\s*$/)) {
        const first = options[0].toLowerCase();
        const prefixes = ["tu préfères le ", "tu préfères la ", "tu préfères les ", "tu préfères ", "vous préférez le ", "vous préférez la ", "vous préférez les ", "vous préférez ", "choisissez entre ", "plutôt "];
        for (const p of prefixes) {
          if (first.startsWith(p)) {
            options[0] = options[0].substring(p.length).trim();
            break;
          }
        }
      }
      return options.map(o => o.charAt(0).toUpperCase() + o.slice(1));
    }
  }

  return null;
}

export function ChatPanel({ chatId, initialMessages = [], onOpenRoadmap, onRoadmapGenerating, onRoadmapGenerated }: ChatPanelProps) {
  const { t } = useTranslation();
  const { messages, sendMessage, status, setMessages } = useChat({
    id: chatId,
    initialMessages
  });
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [hasMicPermission, setHasMicPermission] = useState(true);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const chatFormRef = useRef<HTMLFormElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);
  // Stores the raw MediaStream so we can pass it to Deepgram
  const mediaStreamRef = useRef<MediaStream | null>(null);
  // Tracks already-processed tool call events to prevent duplicate state transitions
  const processedToolCallsRef = useRef<Set<string>>(new Set());

  // Deepgram transcription hook
  const {
    startTranscription,
    stopTranscription,
    interimText,
    finalText,
    reset: resetTranscript,
  } = useDeepgramTranscription();

  // Keep a ref to the "pre-mic" text so we can append instead of overwrite
  const preMicTextRef = useRef<string>("");

  useEffect(() => {
    const timer = setTimeout(() => chatInputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, []);

  const startListening = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error(t("chat.micNotSupported"));
        setIsListening(false);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Store the stream so Deepgram can consume it
      mediaStreamRef.current = stream;
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioContext = new AudioContextCtor();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      setIsListening(true);

      // Save any text already in the input so we can append to it
      preMicTextRef.current = inputValue;
      // Start streaming to Deepgram
      startTranscription(stream);
      let time = 0;

      const updateWaveform = () => {
        if (!analyserRef.current || !dataArrayRef.current) return;
        time += 0.05;
        const data =
          dataArrayRef.current as unknown as Uint8Array<ArrayBuffer>;
        analyserRef.current.getByteFrequencyData(data);
        const numBars = 4;
        const step = Math.max(1, Math.floor(data.length / numBars));

        for (let i = 0; i < numBars; i++) {
          if (!barsRef.current[i]) continue;
          let sum = 0;
          for (let j = 0; j < step; j++) sum += data[i * step + j];
          const avg = sum / step;
          let targetHeight = (avg / 255) * 100;
          targetHeight = targetHeight < 5 ? 5 + Math.sin(time + i * 0.5) * 5 : Math.min(100, targetHeight * 1.5 + 5);
          const currentHeight = parseFloat(barsRef.current[i]!.style.height) || 5;
          const smoothing = targetHeight > currentHeight ? 0.4 : 0.15;
          barsRef.current[i]!.style.height = `${currentHeight + (targetHeight - currentHeight) * smoothing}%`;
        }
        animationFrameRef.current = requestAnimationFrame(updateWaveform);
      };

      updateWaveform();
    } catch (err) {
      if (err instanceof Error && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
        setHasMicPermission(false);
        toast.error("Microphone permission denied");
      } else {
        toast.error(t("chat.micUnavailable"));
      }
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (sourceRef.current) {
      sourceRef.current.mediaStream.getTracks().forEach((track) => track.stop());
      sourceRef.current.disconnect();
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") audioContextRef.current.close();
    // Stop Deepgram and keep final text in input
    stopTranscription();
    // Tracks in mediaStreamRef are already stopped above via sourceRef
    mediaStreamRef.current = null;
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      if (isListening) stopListening();
    };
  }, [isListening]);
  useEffect(() => endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);
  useEffect(() => {
    if (status === "ready") {
      setTimeout(() => chatInputRef.current?.focus(), 10);
    }
  }, [status]);

  const isTyping = status === "submitted" || status === "streaming";
  const hasInput = inputValue.trim().length > 0;

  // Merge Deepgram transcript into the input field while recording is active
  useEffect(() => {
    if (!isListening) return;
    // Build the current live view: pre-mic text + all confirmed finals + current interim
    const base = preMicTextRef.current;
    const confirmed = finalText ? (base ? " " : "") + finalText : "";
    const evolving = interimText ? ((base + confirmed).length > 0 ? " " : "") + interimText : "";
    setInputValue(base + confirmed + evolving);
  }, [isListening, finalText, interimText]);

  // Listen for generateRoadmap tool state changes to drive the panel
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage.role !== "assistant") return;

    for (const part of lastMessage.parts) {
      const isToolPart = part.type.startsWith("tool-") || part.type === "dynamic-tool";
      if (!isToolPart) continue;

      const toolCallId = (part as any).toolCallId;
      const name = (part as any).toolName ?? getToolName(part as any);
      if (name !== "generateRoadmap") continue;

      const state = (part as any).state as string;

      // Tool started → open panel with skeleton
      if ((state === "input-streaming" || state === "input-available") &&
        !processedToolCallsRef.current.has(toolCallId + ":start")
      ) {
        processedToolCallsRef.current.add(toolCallId + ":start");
        onRoadmapGenerating?.();
      }

      // Tool finished → render real roadmap
      if (state === "output-available" &&
        !processedToolCallsRef.current.has(toolCallId + ":end")
      ) {
        processedToolCallsRef.current.add(toolCallId + ":end");
        const output = (part as any).output;
        if (output?.success && output?.roadmapData && onRoadmapGenerated) {
          onRoadmapGenerated(output.roadmapData);
          if (chatId) {
            fetch("/api/roadmaps", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chatId, title: output.roadmapData.title, data: output.roadmapData })
            }).catch(console.error);
          }
        }
      }
    }
  }, [messages, onRoadmapGenerating, onRoadmapGenerated]);

  const getMessageText = (message: (typeof messages)[number]) =>
    message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join("");

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!hasInput || isListening || isTyping) return;

    const text = inputValue.trim();
    setInputValue("");
    resetTranscript();
    preMicTextRef.current = "";
    
    // Title update logic for new chats
    if (chatId && messages.length === 0) {
      const title = text.split(" ").slice(0, 5).join(" ") + (text.split(" ").length > 5 ? "..." : "");
      fetch(`/api/chats/${chatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title })
      }).catch(console.error);
    }
    
    await sendMessage({ text });
    setTimeout(() => chatInputRef.current?.focus(), 10);
  };

  // Sync messages to backend
  useEffect(() => {
    if (chatId && messages.length > 0 && status !== "streaming" && status !== "submitted") {
      fetch(`/api/chats/${chatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages })
      }).catch(console.error);
    }
  }, [messages, status, chatId]);

  return (
    <div className="flex flex-col h-full bg-[#fbfcfd] relative font-sans overflow-hidden">
      <div className={twMerge("flex-1 w-full h-full flex flex-col overflow-hidden relative", messages.length === 0 ? "items-center justify-center p-4" : "")}>
        <div className="absolute top-4 start-6 md:start-8 h-8 hidden md:flex items-center z-20 pointer-events-none">
          <span className="font-bold text-xl md:text-2xl text-[#1D546D] tracking-tight">{t("appName")}</span>
        </div>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center pointer-events-none z-0 mb-0 animate-hero-entrance">
            <div className="bg-[rgba(255,255,255,0)] flex gap-[16px] md:gap-[24px] items-center justify-center p-[10px] relative">
              <div className="h-[143px] md:h-[241px] relative shrink-0 w-[80px] md:w-[135px]">
                <Image alt="" className="object-contain w-full h-full" src="/assets/image-7.png" fill />
              </div>
              <div className="font-['Alfa_Slab_One',sans-serif] leading-[1.2] md:leading-[1.1] not-italic relative text-xl md:text-[35px] text-black max-w-[250px] md:max-w-[450px] xl:max-w-[500px]">
                <p className="mb-0">{t("emptyState.title1")}</p>
                <p className="max-w-[300px] md:max-w-[450px] text-wrap">{t("emptyState.title2")}</p>
              </div>
            </div>
          </div>
        )}
        <div className={twMerge("overflow-y-auto scroll-smooth flex flex-col items-center bg-[#fbfcfd] px-[16px] scrollbar-hide transition-all duration-500 ease-in-out z-0 relative", messages.length === 0 ? "hidden" : "flex-1 opacity-100 pt-[32px] pb-[160px]")} style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          <div className="w-full md:max-w-3xl flex flex-col space-y-8">
            {messages.map((message, index) => {
              const isLastAssistant = index === messages.length - 1 && message.role === "assistant" && status !== "streaming";
              const closedOptions = isLastAssistant ? extractClosedOptions(getMessageText(message)) : null;

              return (
                <div key={message.id} className={twMerge("flex flex-col gap-2 w-full", message.role === "user" ? "items-end" : "items-start")}>
                {/* Tool loading indicators (non-roadmap tools) */}
                {message.role === "assistant" && message.parts
                  .filter((part) => {
                    const isToolPart = part.type.startsWith("tool-") || part.type === "dynamic-tool";
                    const isLoading = (part as any).state === "input-streaming" || (part as any).state === "input-available";
                    const name = (part as any).toolName ?? "";
                    // generateRoadmap has its own card below
                    return isToolPart && isLoading && name !== "generateRoadmap";
                  })
                  .map((part, i) => {
                    const name = (part as any).toolName ?? getToolName(part as any);
                    const label = toolStatusText[name] ?? "Processing data...";
                    return (
                      <div key={i} className="flex items-center gap-2.5 self-start px-4 py-2.5 bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm animate-pulse">
                        <svg className="w-3.5 h-3.5 text-[#1D546D] animate-spin flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                        </svg>
                        <span className="text-[13px] font-medium text-slate-500">{label}</span>
                      </div>
                    );
                  })
                }

                {/* generateRoadmap state-aware card */}
                {message.role === "assistant" && message.parts
                  .filter((part) => {
                    const isToolPart = part.type.startsWith("tool-") || part.type === "dynamic-tool";
                    const name = (part as any).toolName ?? "";
                    return isToolPart && name === "generateRoadmap";
                  })
                  .map((part, i) => {
                    const state = (part as any).state as string;
                    const isBuilding = state === "input-streaming" || state === "input-available";
                    const isDone = state === "output-available";
                    if (!isBuilding && !isDone) return null;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={onOpenRoadmap}
                        className="self-start flex items-center gap-3 px-4 py-3 bg-white border border-[#1D546D]/20 rounded-2xl rounded-bl-sm shadow-sm hover:border-[#1D546D]/40 hover:shadow-md transition-all group cursor-pointer text-left"
                      >
                        {/* Icon */}
                        <div className={twMerge(
                          "p-2 rounded-xl transition-colors",
                          isBuilding ? "bg-[#1D546D]/10" : "bg-[#1D546D]"
                        )}>
                          {isBuilding ? (
                            <svg className="w-4 h-4 text-[#1D546D] animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                            </svg>
                          )}
                        </div>
                        {/* Label */}
                        <div>
                          <p className={twMerge(
                            "text-[13px] font-semibold",
                            isBuilding ? "text-slate-500" : "text-slate-800"
                          )}>
                            {isBuilding
                              ? <span className="animate-pulse">Génération de la roadmap en cours...</span>
                              : "Roadmap Interactive Générée"
                            }
                          </p>
                          {isDone && (
                            <p className="text-[11px] font-medium text-[#1D546D] mt-0.5 group-hover:underline">
                              Voir la roadmap →
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })
                }

                {/* Main message bubble */}
                {getMessageText(message) && (
                  <div
                    className={twMerge(
                      "px-5 py-3.5 rounded-2xl max-w-[85%] shadow-sm",
                      message.role === "user"
                        ? "bg-gradient-to-br from-slate-800 to-slate-900 text-white self-end rounded-br-sm text-[15px] leading-relaxed font-medium"
                        : "bg-white border border-slate-200 text-slate-700 self-start rounded-bl-sm",
                    )}
                  >
                    {message.role === "user" ? (
                      getMessageText(message)
                    ) : (
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => (
                            <p className="text-[15px] leading-relaxed font-medium mb-2 last:mb-0">{children}</p>
                          ),
                          ol: ({ children }) => (
                            <ol className="list-decimal list-outside ps-5 space-y-2 my-2">{children}</ol>
                          ),
                          ul: ({ children }) => (
                            <ul className="list-disc list-outside ps-5 space-y-2 my-2">{children}</ul>
                          ),
                          li: ({ children }) => (
                            <li className="text-[15px] leading-relaxed font-medium">{children}</li>
                          ),
                          strong: ({ children }) => (
                            <strong className="font-semibold text-slate-800">{children}</strong>
                          ),
                          em: ({ children }) => (
                            <em className="italic text-slate-600">{children}</em>
                          ),
                        }}
                      >
                        {normalizeText(getMessageText(message))}
                      </ReactMarkdown>
                    )}
                  </div>
                )}
                {closedOptions && (
                  <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap gap-2 mt-1.5 w-full max-w-[85%] self-start px-0.5">
                    {closedOptions.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setInputValue("");
                          sendMessage({ text: opt });
                        }}
                        className="px-3.5 py-2 bg-white border border-[#1D546D]/20 hover:border-[#1D546D]/50 hover:bg-[#1D546D]/5 text-[#1D546D] font-medium text-[13px] rounded-[10px] shadow-[0_2px_8px_rgba(29,84,109,0.04)] transition-all active:scale-95 text-start"
                      >
                        {opt}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>
            );
          })}
            {isTyping && <div className="px-5 py-4 rounded-2xl bg-white border border-slate-200 self-start rounded-bl-sm shadow-sm flex items-center gap-1.5 min-h-[44px]"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" /><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" /><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" /></div>}
            <div ref={endOfMessagesRef} />
          </div>
        </div>
        <div className={twMerge("flex flex-col items-center z-10 pointer-events-none w-full", messages.length === 0 ? "relative -mt-2 md:-mt-6 animate-hero-entrance" : "absolute inset-x-0 bottom-0 px-4 pb-8 pt-12 bg-gradient-to-t from-[#fbfcfd] via-[#fbfcfd] 80% to-transparent")}>
          <form
            ref={chatFormRef}
            onSubmit={handleFormSubmit}
            onClick={() => chatInputRef.current?.focus()}
            className={twMerge("relative flex flex-col items-start w-full md:max-w-3xl bg-white border border-slate-200 rounded-[24px] transition-all gap-2 px-[17px] pt-[17px] pb-[12px] shadow-[0_8px_30px_rgba(29,84,109,0.12)] pointer-events-auto", isListening ? "border-[#1D546D]/30 ring-1 ring-[#1D546D]/10" : "focus-within:shadow-[0_8px_30px_rgba(29,84,109,0.2)] focus-within:border-[#1D546D]/30")}
          >
            <motion.textarea
              key="typing"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  chatFormRef.current?.requestSubmit();
                }
              }}
              placeholder={t("emptyState.placeholder")}
              className="w-full bg-transparent border-none focus:ring-0 py-0 pl-0 pr-2 text-[16px] text-slate-800 placeholder:text-slate-400 font-medium outline-none resize-none overflow-y-auto block leading-normal custom-scrollbar min-h-[24px]"
              ref={chatInputRef}
            />
            <div className="flex w-full items-end justify-end gap-[16px] mt-1">
              <button type="button" disabled={!hasMicPermission} onClick={() => (isListening ? stopListening() : startListening())} className={twMerge("transition-all rounded-full flex items-center justify-center relative z-20 cursor-pointer size-[20px]", isListening ? "text-[#1c5569]" : !hasMicPermission ? "text-red-500 cursor-not-allowed" : "text-slate-400 hover:text-[#1D546D]")}>
                {!hasMicPermission ? (
                  <MicOff strokeWidth={1.666} className="w-[20px] h-[20px] relative z-10" />
                ) : isListening ? (
                  <div className="flex items-center justify-center gap-[2.5px] w-[20px] h-[16px]">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        ref={(el) => { barsRef.current[i] = el; }}
                        className="w-[2px] bg-[#1c5569] rounded-full transition-all duration-75 origin-center"
                        style={{ height: "4px" }}
                      />
                    ))}
                  </div>
                ) : (
                  <Mic strokeWidth={1.666} className="w-[20px] h-[20px] relative z-10 transition-all" />
                )}
              </button>
              <button type="submit" disabled={!hasInput || isListening || isTyping} className={twMerge("transition-all rounded-full flex items-center justify-center relative z-10 size-[20px]", (!hasInput || isListening || isTyping) ? "text-slate-300 cursor-not-allowed" : "text-slate-500 hover:text-[#1D546D] cursor-pointer")}><Send strokeWidth={1.666} className="w-[20px] h-[20px]" /></button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
