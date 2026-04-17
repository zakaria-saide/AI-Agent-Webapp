"use client";

import { Map as MapIcon, Mic, MicOff, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { MOCK_MESSAGES } from "@/data/mockData";
import { ChatMessage } from "@/types/mowajih";

interface ChatPanelProps {
  onOpenRoadmap: () => void;
}

export function ChatPanel({ onOpenRoadmap }: ChatPanelProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [hasMicPermission, setHasMicPermission] = useState(true);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);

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
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      if (isListening) stopListening();
    };
  }, [isListening]);
  useEffect(() => endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", type: "text", text: inputValue }]);
    setInputValue("");
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 1200);
    setTimeout(() => chatInputRef.current?.focus(), 10);
  };

  const renderMessage = (msg: ChatMessage) => {
    if (msg.type === "widget") {
      return (
        <div onClick={onOpenRoadmap} className="group self-start my-4 w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-slate-800 rounded-l-2xl group-hover:w-1.5 transition-all" />
          <div className="flex items-center justify-between ml-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-slate-100 rounded-xl text-slate-700"><MapIcon className="w-5 h-5" /></div>
              <div>
                <h4 className="font-semibold text-slate-800 text-sm">{msg.text}</h4>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">{t("chat.viewCanvas")}</p>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return <div className={twMerge("px-5 py-3.5 rounded-2xl max-w-[85%] text-[15px] leading-relaxed shadow-sm font-medium", msg.sender === "user" ? "bg-gradient-to-br from-slate-800 to-slate-900 text-white self-end rounded-br-sm" : "bg-white border border-slate-200 text-slate-700 self-start rounded-bl-sm")}>{msg.text}</div>;
  };

  return (
    <div className="flex flex-col h-full bg-[#fbfcfd] relative font-sans overflow-hidden">
      <div className={twMerge("flex-1 w-full h-full flex flex-col overflow-hidden relative", messages.length === 0 ? "items-center justify-center p-4" : "")}>
        <div className="absolute top-4 start-6 md:start-8 h-8 flex items-center z-20 pointer-events-none">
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
            {messages.map((msg) => <div key={msg.id}>{renderMessage(msg)}</div>)}
            {isTyping && <div className="px-5 py-4 rounded-2xl bg-white border border-slate-200 self-start rounded-bl-sm shadow-sm flex items-center gap-1.5 min-h-[44px]"><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" /><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" /><div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" /></div>}
            <div ref={endOfMessagesRef} />
          </div>
        </div>
        <div className={twMerge("flex flex-col items-center z-10 pointer-events-none w-full", messages.length === 0 ? "relative -mt-2 md:-mt-6 animate-hero-entrance" : "absolute inset-x-0 bottom-0 px-4 pb-8 pt-12 bg-gradient-to-t from-[#fbfcfd] via-[#fbfcfd] 80% to-transparent")}>
          <form onSubmit={handleSend} onClick={() => chatInputRef.current?.focus()} className={twMerge("relative flex flex-col items-start w-full md:max-w-3xl bg-white border border-slate-200 rounded-[24px] transition-all gap-2 px-[17px] pt-[17px] pb-[12px] shadow-[0_8px_30px_rgba(29,84,109,0.12)] pointer-events-auto", isListening ? "border-[#1D546D]/30 ring-1 ring-[#1D546D]/10" : "focus-within:shadow-[0_8px_30px_rgba(29,84,109,0.2)] focus-within:border-[#1D546D]/30")}>
            <motion.textarea key="typing" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend(e))} placeholder={t("emptyState.placeholder")} className="w-full bg-transparent border-none focus:ring-0 py-0 pl-0 pr-2 text-[16px] text-slate-800 placeholder:text-slate-400 font-medium outline-none resize-none overflow-y-auto block leading-normal custom-scrollbar min-h-[24px]" ref={chatInputRef} />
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
              <button type="submit" disabled={!inputValue.trim() || isListening} className={twMerge("transition-all rounded-full flex items-center justify-center relative z-10 size-[20px]", (!inputValue.trim() || isListening) ? "text-slate-300 cursor-not-allowed" : "text-slate-500 hover:text-[#1D546D] cursor-pointer")}><Send strokeWidth={1.666} className="w-[20px] h-[20px]" /></button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
