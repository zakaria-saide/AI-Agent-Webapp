"use client";

import "@/lib/i18n";
import { Menu } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Resizable } from "re-resizable";
import { useTranslation } from "react-i18next";
import { Toaster, toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { Sidebar } from "@/components/chat/Sidebar";
import { Logo } from "@/components/brand/Logo";
import { RoadmapPanel } from "@/components/roadmap/RoadmapPanel";
import { MOCK_ROADMAP } from "@/data/mockData";
import { RoadmapData, SemanticRoadmapStep } from "@/types/mowajih";
import { useRouter } from "next/navigation";
import { Message } from "ai";

interface MowajihAppProps {
  chatId?: string;
  initialMessages?: Message[];
}

export function MowajihApp({ chatId, initialMessages = [] }: MowajihAppProps) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";
  const [activeTab, setActiveTab] = useState<"chats" | "roadmaps">("chats");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
  const [isRoadmapOpen, setIsRoadmapOpen] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [chatKey, setChatKey] = useState(0);
  const [panelWidthPx, setPanelWidthPx] = useState(600);
  const [isMaximized, setIsMaximized] = useState(false);
  const [mounted, setMounted] = useState(false);
  // Dynamic roadmap state — starts with mock, replaced when AI generates
  const [roadmapData, setRoadmapData] = useState<RoadmapData>(MOCK_ROADMAP);
  // True while the generateRoadmap tool is actively running
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleNewChat = async () => {
    setIsMobileSidebarOpen(false);
    setIsRoadmapOpen(false);
    setActiveNodeId(null);
    setIsMaximized(false);
    
    try {
      const res = await fetch("/api/chats", { method: "POST" });
      if (res.ok) {
        const newChat = await res.json();
        router.push(`/chat/${newChat.id}`);
      } else {
        toast.error("Failed to create new chat");
      }
    } catch (e) {
      toast.error("Failed to create new chat");
    }
  };

  const handleOpenRoadmap = () => {
    setIsRoadmapOpen(true);
    setIsMaximized(false);
    setActiveNodeId(null);
  };

  /** Called by ChatPanel when generateRoadmap tool starts (state: input-available) */
  const handleRoadmapGenerating = () => {
    setIsGenerating(true);
    setIsRoadmapOpen(true);   // open the panel immediately to show skeleton
    setIsMaximized(false);
    setActiveNodeId(null);
  };

  /** Called by ChatPanel when generateRoadmap tool result arrives */
  const handleRoadmapGenerated = (data: RoadmapData) => {
    setRoadmapData(data);
    setIsGenerating(false);
    setIsRoadmapOpen(true);
    toast.success(t("roadmap.generatedSuccess") || "Roadmap generated!");
  };

  useEffect(() => {
    const handleResize = () => {
      const sidebarWidth = isDesktopSidebarOpen ? 260 : 68;
      const availableWidth = window.innerWidth - sidebarWidth;
      setPanelWidthPx(Math.max(350, Math.min(availableWidth / 2, availableWidth - 350)));
    };
    window.addEventListener("resize", handleResize);
    const timeout = setTimeout(handleResize, 50);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeout);
    };
  }, [isDesktopSidebarOpen]);

  if (!mounted) return null;

  return (
    <div className="flex h-screen w-full bg-[#fbfcfd] font-sans text-slate-800 overflow-hidden">
      <Toaster position="top-center" richColors />
      <div className="md:hidden flex items-center justify-between p-4 bg-white/90 backdrop-blur-md border-b border-slate-200/60 fixed top-0 w-full z-20">
        <div className="flex items-center gap-2.5">
          <button onClick={() => setIsMobileSidebarOpen(true)} className="p-1.5 -ms-1.5 hover:bg-slate-100 rounded-md text-slate-600 transition-colors"><Menu className="w-5 h-5" /></button>
          <div className="flex items-center gap-2"><Logo className="w-6 h-6" /><span className="font-bold text-[15px] tracking-tight">{t("appName")}</span></div>
        </div>
      </div>
      {isMobileSidebarOpen && <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-40 md:hidden transition-opacity" onClick={() => setIsMobileSidebarOpen(false)} />}
      <div className={twMerge("fixed md:static inset-y-0 left-0 rtl:right-0 rtl:left-auto z-50 bg-[#fbfcfd] border-r rtl:border-l rtl:border-r-0 border-slate-200/80 transition-all duration-300 ease-in-out flex flex-col shrink-0", isMobileSidebarOpen ? "translate-x-0 w-[85vw] sm:w-[320px]" : "-translate-x-full rtl:translate-x-full w-[85vw] sm:w-[320px]", isDesktopSidebarOpen ? "md:translate-x-0 rtl:md:translate-x-0 md:w-[260px] md:min-w-[260px]" : "md:translate-x-0 rtl:md:translate-x-0 md:w-[68px] md:min-w-[68px]")}>
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onCloseMobile={() => setIsMobileSidebarOpen(false)} onOpenRoadmap={handleOpenRoadmap} isCollapsed={!isDesktopSidebarOpen} onToggleCollapse={() => setIsDesktopSidebarOpen(!isDesktopSidebarOpen)} onNewChat={handleNewChat} />
      </div>
      <div className="flex-1 flex overflow-hidden relative">
        <div className={twMerge("flex flex-col bg-white pt-[65px] md:pt-0 relative overflow-hidden transition-all duration-300 ease-in-out", isMaximized && isRoadmapOpen ? "hidden" : "flex-1 min-w-[350px]")}>
          <ChatPanel
            key={chatId}
            chatId={chatId}
            initialMessages={initialMessages}
            onOpenRoadmap={handleOpenRoadmap}
            onRoadmapGenerating={handleRoadmapGenerating}
            onRoadmapGenerated={handleRoadmapGenerated}
          />
        </div>
        <AnimatePresence mode="wait">
          {isRoadmapOpen && (
            <>
              <motion.div initial={{ x: isRtl ? "-100%" : "100%", opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: isRtl ? "-100%" : "100%", opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="md:hidden fixed inset-0 z-50 bg-[#f8fafc] overflow-hidden flex flex-col">
                <RoadmapPanel roadmapData={roadmapData} onClose={() => setIsRoadmapOpen(false)} activeNodeId={activeNodeId} onNodeClick={(node: SemanticRoadmapStep) => setActiveNodeId((prev) => (prev === node.id ? null : node.id))} isGenerating={isGenerating} />
              </motion.div>
              <motion.div initial={{ opacity: 0, x: isRtl ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, width: 0, x: isRtl ? -20 : 20 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className={twMerge("hidden md:flex relative h-full z-40 bg-[#f8fafc] border-l rtl:border-r rtl:border-l-0 border-slate-200", isMaximized ? "flex-1 w-full" : "flex-shrink-0")}>
                <Resizable size={{ width: isMaximized ? "100%" : panelWidthPx, height: "100%" }} minWidth={isMaximized ? "100%" : 350} maxWidth={isMaximized ? "100%" : `calc(100vw - ${isDesktopSidebarOpen ? 260 : 68}px - 350px)`} enable={{ left: !isMaximized && !isRtl, right: !isMaximized && isRtl, top: false, bottom: false, topRight: false, bottomRight: false, bottomLeft: false, topLeft: false }} className="h-full flex flex-col bg-white overflow-hidden">
                  <RoadmapPanel roadmapData={roadmapData} onClose={() => setIsRoadmapOpen(false)} activeNodeId={activeNodeId} onNodeClick={(node: SemanticRoadmapStep) => setActiveNodeId((prev) => (prev === node.id ? null : node.id))} isMaximized={isMaximized} onToggleMaximize={() => setIsMaximized(!isMaximized)} isGenerating={isGenerating} />
                </Resizable>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
