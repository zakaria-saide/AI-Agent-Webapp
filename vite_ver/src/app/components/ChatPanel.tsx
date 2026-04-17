import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Map as MapIcon, ChevronRight, PanelLeft } from 'lucide-react';
import { MOCK_MESSAGES } from '../mockData';
import { ChatMessage } from '../types';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import imgImage3 from "../../imports/image-7.png";

import { useTranslation } from 'react-i18next';

interface ChatPanelProps {
  onOpenRoadmap: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onNewChat?: () => void;
  resetToken?: number;
}

export function ChatPanel({ onOpenRoadmap, isSidebarOpen = true, onToggleSidebar, onNewChat, resetToken = 0 }: ChatPanelProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  
  // Audio visualization refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);
  const micGlowRef = useRef<HTMLDivElement>(null);

  // Auto-focus input on mount or when resetToken changes
  useEffect(() => {
    const timer = setTimeout(() => {
      chatInputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, [resetToken]);

  const startListening = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error(t('chat.micNotSupported'));
        setIsListening(false);
        return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      
      analyser.fftSize = 64; 
      analyser.smoothingTimeConstant = 0.5;
      
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;
      
      const bufferLength = analyser.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);
      
      setIsListening(true);
      
      let time = 0;
      
      const updateWaveform = () => {
        if (!analyserRef.current || !dataArrayRef.current) return;
        time += 0.05;
        
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const data = dataArrayRef.current;
        
        const numBars = 16;
        const step = Math.floor(data.length / numBars);
        let totalVolume = 0;
        
        for (let i = 0; i < numBars; i++) {
          if (barsRef.current[i]) {
            let sum = 0;
            for (let j = 0; j < step; j++) {
              sum += data[i * step + j];
            }
            const avg = sum / step;
            totalVolume += avg;
            
            let targetHeight = (avg / 255) * 100;
            
            if (targetHeight < 5) {
              targetHeight = 15 + Math.sin(time + i * 0.5) * 5;
            } else {
              targetHeight = Math.min(100, targetHeight * 1.5 + 10);
            }
            
            const currentHeight = parseFloat(barsRef.current[i]!.style.height) || 15;
            const smoothing = targetHeight > currentHeight ? 0.4 : 0.15;
            const newHeight = currentHeight + (targetHeight - currentHeight) * smoothing;
            
            barsRef.current[i]!.style.height = `${newHeight}%`;
          }
        }
        
        if (micGlowRef.current) {
          const overallAvg = totalVolume / numBars;
          let targetScale = 1;
          let targetOpacity = 0;
          
          if (overallAvg < 5) {
            targetScale = 1.1 + Math.sin(time * 0.5) * 0.05;
            targetOpacity = 0.2 + Math.sin(time * 0.5) * 0.1;
          } else {
            targetScale = 1 + (overallAvg / 255) * 0.8;
            targetOpacity = Math.min(0.6, 0.2 + (overallAvg / 255) * 0.5);
          }
          
          const currentScale = parseFloat(micGlowRef.current.style.transform?.replace(/[^0-9.]/g, '')) || 1;
          const currentOpac = parseFloat(micGlowRef.current.style.opacity) || 0.2;
          
          const sSmoothing = targetScale > currentScale ? 0.3 : 0.1;
          const oSmoothing = targetOpacity > currentOpac ? 0.3 : 0.1;
          
          const newScale = currentScale + (targetScale - currentScale) * sSmoothing;
          const newOpac = currentOpac + (targetOpacity - currentOpac) * oSmoothing;
          
          micGlowRef.current.style.transform = `scale(${newScale})`;
          micGlowRef.current.style.opacity = newOpac.toString();
        }
        
        animationFrameRef.current = requestAnimationFrame(updateWaveform);
      };
      
      updateWaveform();
      
    } catch (err: any) {
      setIsListening(false);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        toast.error(t('chat.micDenied'));
      } else {
        toast.error(t('chat.micUnavailable'));
      }
    }
  };

  const stopListening = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (sourceRef.current) {
      sourceRef.current.mediaStream.getTracks().forEach(track => track.stop());
      sourceRef.current.disconnect();
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    setIsListening(false);
  };

  // Reset chat when resetToken changes
  useEffect(() => {
    if (resetToken !== undefined && resetToken > 0) {
      setMessages([]);
      setInputValue('');
      stopListening();
    }
  }, [resetToken]);

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  useEffect(() => {
    return () => {
      if (isListening) {
        stopListening();
      }
    };
  }, [isListening]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), sender: 'user', type: 'text', text: inputValue },
    ]);
    setInputValue('');
    setIsTyping(true);
    setTimeout(() => setIsTyping(false), 2000);
    
    // Maintain focus on the input after sending
    setTimeout(() => {
      if (chatInputRef.current) {
        chatInputRef.current.focus();
      }
    }, 10);
  };

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const renderMessage = (msg: ChatMessage) => {
    switch (msg.type) {
      case 'text':
        return (
          <div
            className={twMerge(
              "px-5 py-3.5 rounded-2xl max-w-[85%] text-[15px] leading-relaxed shadow-sm font-medium",
              msg.sender === 'user'
                ? "bg-gradient-to-br from-slate-800 to-slate-900 text-white self-end rounded-br-sm"
                : "bg-white border border-slate-200 text-slate-700 self-start rounded-bl-sm"
            )}
            style={{ whiteSpace: 'pre-wrap' }}
          >
            {msg.text}
          </div>
        );

      case 'button_group':
        return (
          <div className="flex flex-col gap-2 self-start w-full max-w-[90%] my-2">
            {msg.text && (
              <div className="px-5 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 rounded-bl-sm text-[15px] shadow-sm font-medium">
                {msg.text}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              {msg.options?.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: Date.now().toString(),
                        sender: 'user',
                        type: 'text',
                        text: option,
                      },
                    ]);
                    setIsTyping(true);
                    setTimeout(() => setIsTyping(false), 1500);
                  }}
                  className="px-4 py-2.5 rounded-full border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-sm font-semibold shadow-sm"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        );

      case 'widget':
        return (
          <div
            onClick={onOpenRoadmap}
            className="group self-start my-4 w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer overflow-hidden relative"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-slate-800 rounded-l-2xl group-hover:w-1.5 transition-all" />
            <div className="flex items-center justify-between ml-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-slate-100 rounded-xl text-slate-700">
                  <MapIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 text-sm">
                    {msg.text}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    {t('chat.viewCanvas')}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-700 rtl:group-hover:-translate-x-0.5 group-hover:translate-x-0.5 transition-all rtl:rotate-180" />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#fbfcfd] relative font-sans overflow-hidden">
      {/* Header - Desktop Optional, useful for context */}
      <div className="hidden md:flex items-center justify-between p-4 border-b border-slate-100/60 bg-[#fbfcfd]/80 backdrop-blur-md sticky top-0 z-10 shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="font-semibold text-slate-800 tracking-tight flex items-center gap-2.5">
            {t('appName')}
          </h2>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: "100vh" }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 2, ease: [0.25, 1, 0.5, 1] }}
        className="flex-1 flex flex-col overflow-hidden relative"
      >
        {/* Empty State Banner */}
        <AnimatePresence>
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20, filter: 'blur(4px)' }}
              transition={{ duration: 0.4 }}
              className="absolute inset-x-0 top-0 bottom-1/2 pb-8 flex flex-col items-center justify-end pointer-events-none z-0"
            >
              <div className="flex items-center justify-center gap-4 w-full max-w-2xl px-4 pointer-events-auto">
                <div className="bg-[rgba(255,255,255,0)] content-stretch flex gap-[10px] items-center justify-center p-[10px] relative size-full">
                  <div className="h-[143px] md:h-[241px] relative shrink-0 w-[80px] md:w-[135px]">
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <img alt="" className="object-contain w-full h-full" src={imgImage3} />
                    </div>
                  </div>
                  <div className="font-['Alfa_Slab_One',sans-serif] leading-[1.2] md:leading-[1.1] not-italic relative text-xl md:text-[35px] text-black">
                    <p className="mb-0">{t('emptyState.title1')}</p>
                    <p>{t('emptyState.title2')}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message Feed */}
        <div className={twMerge(
          "flex-1 overflow-y-auto scroll-smooth flex flex-col items-center bg-[#fbfcfd] px-[16px] scrollbar-hide transition-all duration-500 ease-in-out z-0 relative",
          messages.length === 0 ? "opacity-0 pointer-events-none pt-[32px]" : "opacity-100 pt-[32px] pb-[160px]"
        )} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div className="w-full md:max-w-3xl flex flex-col space-y-6">
            <div className="w-full flex flex-col space-y-8">
              {messages.map((msg) => (
                <React.Fragment key={msg.id}>{renderMessage(msg)}</React.Fragment>
              ))}
              
              {/* AI is Typing Indicator */}
              {isTyping && (
                 <div className="px-5 py-4 rounded-2xl bg-white border border-slate-200 self-start rounded-bl-sm shadow-sm flex items-center gap-1.5 min-h-[44px]">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                 </div>
              )}
              <div ref={endOfMessagesRef} />
            </div>
          </div>
        </div>

        {/* Input Area */}
        <div className={twMerge(
          "absolute inset-x-0 px-4 flex flex-col items-center z-10 pointer-events-none",
          messages.length === 0 
            ? "top-1/2 -translate-y-1/2 mt-4" 
            : "bottom-0 pb-8 pt-12 bg-gradient-to-t from-[#fbfcfd] via-[#fbfcfd] 80% to-transparent"
        )}>
          <motion.div 
            layout
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-full md:max-w-3xl flex flex-col items-center mx-auto pointer-events-auto"
          >
            <form
              onSubmit={handleSend}
              onClick={() => chatInputRef.current?.focus()}
              className={twMerge(
                "relative flex flex-col items-start w-full bg-white border border-slate-200 rounded-[24px] transition-all gap-2 px-[17px] pt-[17px] pb-[12px] shadow-[0_8px_30px_rgba(29,84,109,0.12)]",
                isListening 
                  ? "border-[#1D546D]/30 ring-1 ring-[#1D546D]/10" 
                  : "focus-within:shadow-[0_8px_30px_rgba(29,84,109,0.2)] focus-within:border-[#1D546D]/30"
              )}
            >
              <div className="flex-1 relative flex items-start w-full min-h-[24px]">
                <AnimatePresence mode="wait">
                  {isListening ? (
                    <motion.div
                      key="listening"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.2 }}
                      className="absolute inset-0 flex items-center justify-center w-full"
                    >
                      <div className="flex items-center justify-center gap-[4px] h-8 w-full">
                        {Array.from({ length: 16 }).map((_, i) => (
                          <div
                            key={i}
                            ref={(el) => {
                              barsRef.current[i] = el;
                            }}
                            className="w-[4px] bg-[#1D546D] rounded-full transition-[height] duration-[50ms]"
                            style={{ height: '15%' }}
                          />
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.textarea
                      key="typing"
                      autoFocus
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      transition={{ duration: 0.2 }}
                      value={inputValue}
                      onChange={(e) => {
                        setInputValue(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px';
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend(e);
                        }
                      }}
                      placeholder={t('emptyState.placeholder')}
                      className="w-full bg-transparent border-none focus:ring-0 py-0 pl-0 pr-2 rtl:pl-2 rtl:pr-0 text-[16px] text-slate-800 placeholder:text-slate-400 font-medium outline-none resize-none overflow-y-auto block leading-normal custom-scrollbar"
                      style={{ minHeight: '24px', height: '24px' }}
                      ref={chatInputRef}
                    />
                  )}
                </AnimatePresence>
              </div>

              <div className="flex w-full items-end justify-between mt-1">
                <div className="shrink-0" />
                <div className="flex items-center gap-[16px]">
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={twMerge(
                      "transition-all rounded-full flex items-center justify-center relative z-10 cursor-pointer size-[20px]",
                      isListening 
                        ? "text-[#1D546D]" 
                        : "text-slate-400 hover:text-[#1D546D]"
                    )}
                    title={isListening ? "Stop listening" : "Use Voice Input"}
                  >
                    {isListening && (
                      <div
                        ref={micGlowRef}
                        style={{ transform: 'scale(1)', opacity: 0.2 }}
                        className="absolute inset-[-10px] bg-[#1D546D]/20 rounded-full z-0 transition-transform duration-[50ms]"
                      />
                    )}
                    <Mic strokeWidth={1.666} className="w-[20px] h-[20px] relative z-10" />
                  </button>

                  <button
                    type="submit"
                    disabled={!inputValue.trim() || isListening}
                    className={twMerge(
                      "transition-all rounded-full flex items-center justify-center relative z-10 size-[20px]",
                      (!inputValue.trim() || isListening)
                        ? "text-slate-300 cursor-not-allowed"
                        : "text-slate-500 hover:text-[#1D546D] cursor-pointer"
                    )}
                  >
                    <Send strokeWidth={1.666} className="w-[20px] h-[20px]" />
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}