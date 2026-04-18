"use client";

import { ChevronRight, PanelLeft, PenSquare, Search, X } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import useSWR from "swr";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";

const fetcher = (url: string) => fetch(url).then(res => res.json());

interface SidebarProps {
  activeTab: "chats" | "roadmaps";
  setActiveTab: (tab: "chats" | "roadmaps") => void;
  onCloseMobile: () => void;
  onOpenRoadmap?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onNewChat?: () => void;
}

function Tooltip({ children, label, side = "bottom" }: { children: React.ReactNode; label: string; side?: "right" | "bottom" }) {
  return (
    <div className="relative flex items-center justify-center group/tooltip">
      {children}
      <div className={twMerge("hidden md:block absolute bg-slate-900 text-white text-[11px] font-semibold rounded-md opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity duration-200 whitespace-nowrap z-[100] px-2.5 py-1.5 shadow-sm border border-slate-800", side === "right" ? "left-full ml-3 rtl:right-full rtl:left-auto rtl:mr-3 rtl:ml-0 top-1/2 -translate-y-1/2" : "top-full mt-2 left-1/2 rtl:right-1/2 rtl:left-auto translate-x-1/2 rtl:translate-x-1/2 -translate-x-1/2")}>
        {label}
      </div>
    </div>
  );
}

export function Sidebar({ activeTab, setActiveTab, onCloseMobile, onOpenRoadmap, isCollapsed = false, onToggleCollapse, onNewChat }: SidebarProps) {
  const { t } = useTranslation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: chats } = useSWR("/api/chats", fetcher, { fallbackData: [] });
  const { data: roadmaps } = useSWR("/api/roadmaps", fetcher, { fallbackData: [] });

  const handleSearchIconClick = () => {
    if (isCollapsed && onToggleCollapse) {
      onToggleCollapse();
      setTimeout(() => searchInputRef.current?.focus(), 350);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#fbfcfd] font-sans transition-all duration-300 w-full">
      <div className={twMerge("flex w-full items-center px-4 pt-4 pb-2 transition-all duration-300 shrink-0", isCollapsed && "md:justify-center md:px-0")}>
        <Logo className="w-8 h-8 shrink-0" />
      </div>
      <div className={twMerge("transition-all duration-300 shrink-0", isCollapsed ? "md:h-4" : "h-1")} />
      <div className={twMerge("flex flex-row items-center justify-between px-3 mb-2 transition-all duration-300 w-full shrink-0", isCollapsed && "md:flex-col md:items-center md:gap-3 md:px-0 md:mb-4")}>
        <Tooltip label={isCollapsed ? "Expand sidebar" : "Close sidebar"} side={isCollapsed ? "right" : "bottom"}>
          <button onClick={onToggleCollapse} className="hidden md:flex p-2 hover:bg-slate-200/60 rounded-lg text-slate-600 hover:text-[#1D546D] transition-colors">
            <PanelLeft className="w-5 h-5 rtl:-scale-x-100" />
          </button>
        </Tooltip>
        <div className={twMerge("flex flex-row items-center gap-1", isCollapsed && "md:flex-col md:gap-3")}>
          <Tooltip label={t("sidebar.newChat")} side={isCollapsed ? "right" : "bottom"}>
            <button onClick={() => (onNewChat ? onNewChat() : onCloseMobile())} className="p-2 hover:bg-slate-200/60 rounded-lg text-slate-600 hover:text-[#1D546D] transition-colors">
              <PenSquare className="w-5 h-5" />
            </button>
          </Tooltip>
          <button onClick={onCloseMobile} className="p-2 hover:bg-slate-200/60 rounded-lg text-slate-600 hover:text-[#1D546D] transition-colors md:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className={twMerge("px-3 mb-4 transition-all duration-300 w-full shrink-0", isCollapsed ? "md:flex md:justify-center md:px-0 md:mb-2" : "")}>
        {isCollapsed ? (
          <>
            <div className="hidden md:block">
              <Tooltip label="Search" side="right">
                <button className="p-2 hover:bg-slate-200/60 rounded-lg text-slate-600 hover:text-[#1D546D] transition-colors" onClick={handleSearchIconClick}>
                  <Search className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>
            <div className="md:hidden relative group flex items-center w-full">
              <Search className="w-4 h-4 text-slate-400 absolute start-3" />
              <input ref={searchInputRef} type="text" placeholder={t("sidebar.search", "Search conversations...")} className="w-full bg-[#E5E5E5] hover:bg-[#d8d8d8] text-slate-900 text-sm font-medium placeholder:text-slate-500 rounded-xl py-2 px-9 border-none focus:ring-2 focus:ring-slate-300 transition-colors outline-none h-[40px]" />
            </div>
          </>
        ) : (
          <div className="relative group flex items-center w-full">
            <Search className="w-4 h-4 text-slate-400 absolute start-3" />
            <input ref={searchInputRef} type="text" placeholder={t("sidebar.search", "Search conversations...")} className="w-full bg-[#E5E5E5] hover:bg-[#d8d8d8] text-slate-900 text-sm font-medium placeholder:text-slate-500 rounded-xl py-2 px-9 border-none focus:ring-2 focus:ring-slate-300 transition-colors outline-none h-[40px]" />
          </div>
        )}
      </div>
      <div className={twMerge("flex-1 flex flex-col overflow-hidden transition-all duration-300", isCollapsed && "md:opacity-0 md:pointer-events-none md:hidden")}>
        <div className="flex px-4 gap-4 mb-2 flex-shrink-0">
          <button onClick={() => setActiveTab("chats")} className={`pb-3 text-[13px] font-semibold transition-colors relative px-1 ${activeTab === "chats" ? "text-slate-800" : "text-slate-400 hover:text-slate-600"}`}>{t("sidebar.conversations", "Conversations")}{activeTab === "chats" && <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-slate-800 rounded-t-full" />}</button>
          <button onClick={() => setActiveTab("roadmaps")} className={`pb-3 text-[13px] font-semibold transition-colors relative px-1 ${activeTab === "roadmaps" ? "text-slate-800" : "text-slate-400 hover:text-slate-600"}`}>{t("sidebar.roadmaps", "Roadmaps")}{activeTab === "roadmaps" && <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-slate-800 rounded-t-full" />}</button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4 pt-1 scrollbar-hide" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
          {activeTab === "chats" ? (
            <div className="space-y-0.5">{chats.map((session: any) => (<Link key={session.id} href={`/chat/${session.id}`} className="w-full flex flex-col gap-1 px-3 py-2.5 rounded-[10px] hover:bg-slate-200/50 transition-all text-start group"><div className="flex items-center justify-between w-full"><p className="text-[13px] text-slate-700 font-medium truncate group-hover:text-slate-900">{session.title}</p></div></Link>))}</div>
          ) : (
            <div className="space-y-3">
              <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">{t("sidebar.savedCanvas", "Saved Canvas")}</h3>
              <div className="grid gap-2.5 px-2">{roadmaps.map((roadmap: any) => (<a key={roadmap.id} href={`/roadmap/${roadmap.id}`} target="_blank" rel="noopener noreferrer" className="w-full flex flex-col items-start gap-0 bg-white rounded-[10px] border border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.02)] hover:border-slate-300 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all text-start overflow-hidden group"><div className="p-3 w-full flex items-center justify-between"><p className="text-[12px] font-medium text-slate-700 line-clamp-1">{roadmap.title}</p><ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors rtl:rotate-180" /></div></a>))}</div>
            </div>
          )}
        </div>
      </div>
      <div className={twMerge("p-3 mt-auto bg-[#fbfcfd] transition-all duration-300 shrink-0", isCollapsed && "md:p-2 md:flex md:flex-col md:items-center md:gap-3")}>
        <LanguageSwitcher isCollapsed={isCollapsed} />
      </div>
    </div>
  );
}
