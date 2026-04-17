import React, { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { ChatPanel } from "./components/ChatPanel";
import { RoadmapPanel } from "./components/RoadmapPanel";
import { RoadmapNodeData, RoadmapData } from "./types";
import { MOCK_ROADMAP } from "./mockData";
import { Menu } from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion, AnimatePresence } from "motion/react";
import { Resizable } from "re-resizable";
import { Toaster } from "sonner";
import { Logo } from "./components/Logo";
import "./i18n";
import { useTranslation } from "react-i18next";

export default function App() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<
    "chats" | "roadmaps"
  >("chats");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] =
    useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] =
    useState(false);
  const [isRoadmapOpen, setIsRoadmapOpen] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState<
    string | null
  >(null);
  const [chatKey, setChatKey] = useState(0); // Key to force chat panel reset

  // Split pane state
  const [panelWidthPx, setPanelWidthPx] = useState(600); // default desktop split
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleNewChat = () => {
    // Close mobile sidebar
    setIsMobileSidebarOpen(false);

    // Close roadmap panel
    setIsRoadmapOpen(false);
    setActiveNodeId(null);
    setIsMaximized(false);

    // Reset chat by incrementing key (forces ChatPanel to remount)
    setChatKey((prev) => prev + 1);
  };

  const handleOpenRoadmap = () => {
    setIsRoadmapOpen(true);
    setIsMaximized(false);
    setActiveNodeId(null);

    // Set roadmap to 50% of available width
    const sidebarWidth = isDesktopSidebarOpen ? 260 : 68;
    const availableWidth = window.innerWidth - sidebarWidth;
    setPanelWidthPx(availableWidth / 2);
  };

  const handleCloseRoadmap = () => {
    setIsRoadmapOpen(false);
    setActiveNodeId(null);
  };

  const handleNodeClick = (node: RoadmapNodeData) => {
    setActiveNodeId((prev) =>
      prev === node.id ? null : node.id,
    );
  };

  useEffect(() => {
    const handleResize = () => {
      const sidebarWidth = isDesktopSidebarOpen ? 260 : 68;
      const availableWidth = window.innerWidth - sidebarWidth;
      const minChatWidth = 350;
      const minRoadmapWidth = 350;
      const maxAllowed = availableWidth - minChatWidth;

      // If roadmap is open and not maximized, maintain 50/50 split if possible
      if (isRoadmapOpen && !isMaximized && !isDragging) {
        const fiftyPercent = availableWidth / 2;
        // Only set to 50% if both panels will meet minimum width requirements
        if (
          fiftyPercent >= minRoadmapWidth &&
          fiftyPercent >= minChatWidth
        ) {
          setPanelWidthPx(fiftyPercent);
        } else {
          // Otherwise respect minimums
          setPanelWidthPx(
            Math.max(
              minRoadmapWidth,
              Math.min(fiftyPercent, maxAllowed),
            ),
          );
        }
      } else if (panelWidthPx > maxAllowed && !isMaximized) {
        setPanelWidthPx(Math.max(minRoadmapWidth, maxAllowed));
      }
    };

    window.addEventListener("resize", handleResize);
    const timeout = setTimeout(handleResize, 50);
    return () => {
      window.removeEventListener("resize", handleResize);
      clearTimeout(timeout);
    };
  }, [
    panelWidthPx,
    isDesktopSidebarOpen,
    isMaximized,
    isRoadmapOpen,
    isDragging,
  ]);

  return (
    <div className="flex h-screen w-full bg-[#fbfcfd] font-sans text-slate-800 overflow-hidden">
      <Toaster position="top-center" richColors />
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white/90 backdrop-blur-md border-b border-slate-200/60 fixed top-0 w-full z-20 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-1.5 -ms-1.5 hover:bg-slate-100 rounded-md text-slate-600 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Logo className="w-6 h-6" />
            <span className="font-bold text-[15px] tracking-tight">
              {t("appName")}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Overlay Background */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <div
        className={twMerge(
          "fixed md:static inset-y-0 start-0 z-50 bg-[#fbfcfd] border-e border-slate-200/80 transition-all duration-300 ease-in-out shadow-2xl md:shadow-none flex flex-col shrink-0",
          isMobileSidebarOpen
            ? "translate-x-0 w-[85vw] sm:w-[320px]"
            : "-translate-x-full rtl:translate-x-full w-[85vw] sm:w-[320px]",
          isDesktopSidebarOpen
            ? "md:translate-x-0 rtl:md:translate-x-0 md:w-[260px] md:min-w-[260px] md:opacity-100"
            : "md:translate-x-0 rtl:md:translate-x-0 md:w-[68px] md:min-w-[68px] md:opacity-100",
        )}
      >
        <div className="w-full h-full shrink-0 flex flex-col">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onOpenRoadmap={handleOpenRoadmap}
            isCollapsed={!isDesktopSidebarOpen}
            onToggleCollapse={() =>
              setIsDesktopSidebarOpen(!isDesktopSidebarOpen)
            }
            onNewChat={handleNewChat}
          />
        </div>
      </div>

      {/* Main Workspace Area (Chat + Split View) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Center Chat Panel */}
        <div
          className={twMerge(
            "flex-1 flex flex-col bg-white pt-[65px] md:pt-0 relative overflow-hidden transition-all duration-300 ease-in-out",
            isMaximized && isRoadmapOpen
              ? "hidden md:flex md:w-0 md:opacity-0 md:overflow-hidden md:flex-none md:min-w-0"
              : "flex min-w-[350px]",
          )}
        >
          <ChatPanel
            onOpenRoadmap={handleOpenRoadmap}
            isSidebarOpen={isDesktopSidebarOpen}
            onToggleSidebar={() =>
              setIsDesktopSidebarOpen(!isDesktopSidebarOpen)
            }
            onNewChat={handleNewChat}
            resetToken={chatKey}
          />
        </div>

        {/* Right Roadmap Panel */}
        <AnimatePresence mode="wait">
          {isRoadmapOpen && (
            <>
              {/* Mobile View (Fixed full screen overlay) */}
              <motion.div
                initial={{ x: "100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                }}
                className="md:hidden fixed inset-0 z-50 bg-[#f8fafc] overflow-hidden flex flex-col"
              >
                <RoadmapPanel
                  roadmapData={MOCK_ROADMAP}
                  onClose={handleCloseRoadmap}
                  activeNodeId={activeNodeId}
                  onNodeClick={handleNodeClick}
                />
              </motion.div>

              {/* Desktop View (Resizable Split Pane) */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, width: 0, x: 20 }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                }}
                className={twMerge(
                  "hidden md:flex relative h-full z-40 bg-[#f8fafc] border-l rtl:border-l-0 rtl:border-r border-slate-200",
                  isMaximized
                    ? "flex-1 w-full"
                    : "flex-shrink-0",
                )}
              >
                <Resizable
                  size={{
                    width: isMaximized ? "100%" : panelWidthPx,
                    height: "100%",
                  }}
                  onResizeStart={() => setIsDragging(true)}
                  onResizeStop={(e, direction, ref, d) => {
                    setIsDragging(false);
                    setPanelWidthPx(ref.offsetWidth);
                  }}
                  minWidth={isMaximized ? "100%" : 350}
                  maxWidth={
                    isMaximized
                      ? "100%"
                      : `calc(100vw - ${isDesktopSidebarOpen ? 260 : 68}px - 350px)`
                  }
                  enable={
                    document.documentElement.dir === "rtl"
                      ? {
                          right: !isMaximized,
                          top: false,
                          left: false,
                          bottom: false,
                          topRight: false,
                          bottomRight: false,
                          bottomLeft: false,
                          topLeft: false,
                        }
                      : {
                          left: !isMaximized,
                          top: false,
                          right: false,
                          bottom: false,
                          topRight: false,
                          bottomRight: false,
                          bottomLeft: false,
                          topLeft: false,
                        }
                  }
                  handleComponent={
                    document.documentElement.dir === "rtl"
                      ? {
                          right: (
                            <div
                              className={twMerge(
                                "group absolute top-0 bottom-0 right-[-6px] w-3 flex items-center justify-center z-50 transition-colors",
                                !isMaximized
                                  ? "cursor-col-resize hover:bg-slate-300/30"
                                  : "hidden",
                              )}
                            >
                              <div className="w-1 h-8 bg-slate-300 rounded-full group-hover:bg-slate-400 transition-colors" />
                            </div>
                          ),
                        }
                      : {
                          left: (
                            <div
                              className={twMerge(
                                "group absolute top-0 bottom-0 left-[-6px] w-3 flex items-center justify-center z-50 transition-colors",
                                !isMaximized
                                  ? "cursor-col-resize hover:bg-slate-300/30"
                                  : "hidden",
                              )}
                            >
                              <div className="w-1 h-8 bg-slate-300 rounded-full group-hover:bg-slate-400 transition-colors" />
                            </div>
                          ),
                        }
                  }
                  className={twMerge(
                    "h-full flex flex-col bg-white overflow-hidden shadow-2xl md:shadow-none",
                    !isDragging
                      ? "transition-[width] duration-300 ease-in-out"
                      : "",
                  )}
                >
                  <RoadmapPanel
                    roadmapData={MOCK_ROADMAP}
                    onClose={handleCloseRoadmap}
                    activeNodeId={activeNodeId}
                    onNodeClick={handleNodeClick}
                    isMaximized={isMaximized}
                    onToggleMaximize={() =>
                      setIsMaximized(!isMaximized)
                    }
                  />
                </Resizable>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}