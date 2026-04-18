"use client";

import "@xyflow/react/dist/style.css";
import { ChevronLeft, Map as MapIcon, Maximize2, Minimize2, Move, RefreshCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import { Background, BackgroundVariant, MiniMap, ReactFlow, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { RoadmapData, SemanticRoadmapStep } from "@/types/mowajih";
import { transformSemanticToFlow } from "@/lib/roadmap-transformer";
import { semanticNodeTypes } from "./nodes/SemanticNodes";

interface RoadmapPanelProps {
  roadmapData: RoadmapData;
  onClose: () => void;
  activeNodeId: string | null;
  onNodeClick: (node: SemanticRoadmapStep) => void;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
  isGenerating?: boolean;
}

function FlowCanvas({
  roadmapData,
  activeNodeId,
  onNodeClick,
  isMaximized,
}: {
  roadmapData: RoadmapData;
  activeNodeId: string | null;
  onNodeClick: (node: SemanticRoadmapStep) => void;
  isMaximized: boolean;
}) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    const { nodes, edges } = transformSemanticToFlow(roadmapData);
    // Attach isActive prop correctly
    const nodesWithActiveState = nodes.map(n => ({
      ...n,
      data: {
        ...n.data,
        isActive: n.id === activeNodeId
      }
    }));
    return { nodes: nodesWithActiveState, edges };
  }, [roadmapData, activeNodeId]);

  useEffect(() => {
    requestAnimationFrame(() => {
      fitView({ padding: 0.2, duration: 300 });
    });
  }, [roadmapData.id, isMaximized, fitView]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <div className="absolute top-4 left-4 z-20 flex flex-col bg-white shadow-sm border border-slate-200 rounded-lg overflow-hidden">
        <button onClick={() => zoomIn({ duration: 300 })} className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors border-b border-slate-100" title={t("roadmap.zoomIn")}><ZoomIn className="w-4 h-4" /></button>
        <button onClick={() => fitView({ duration: 300, padding: 0.2 })} className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors border-b border-slate-100" title={t("roadmap.recenter")}><Move className="w-4 h-4" /></button>
        <button onClick={() => zoomOut({ duration: 300 })} className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors" title={t("roadmap.zoomOut")}><ZoomOut className="w-4 h-4" /></button>
      </div>
      <ReactFlow
        nodes={layoutedNodes}
        edges={layoutedEdges}
        nodeTypes={semanticNodeTypes}
        onNodeClick={(_, node) => onNodeClick((node.data as unknown as { step: SemanticRoadmapStep }).step)}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnScroll={false}
        zoomOnScroll
        minZoom={0.1}
        maxZoom={3}
      >
        <Background color="#cbd5e1" variant={BackgroundVariant.Dots} gap={40} size={1.5} />
        <MiniMap zoomable pannable position="bottom-left" style={{ width: 200, height: 150 }} className="bg-white border border-slate-200 rounded-lg shadow-sm !m-4" />
      </ReactFlow>
    </div>
  );
}

export function RoadmapPanel({ roadmapData, onClose, activeNodeId, onNodeClick, isMaximized = false, onToggleMaximize, isGenerating = false }: RoadmapPanelProps) {
  const { t } = useTranslation();
  const activeNode = roadmapData.steps.find((n) => n.id === activeNodeId);
  
  return (
    <div className="flex flex-col h-full bg-[#f8fafc] w-full relative overflow-hidden">
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.3 }} className="flex items-center justify-between px-5 py-4 bg-white/90 backdrop-blur-md border-b border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-20 shrink-0">
        <div className="flex items-center gap-3 w-full">
          <button onClick={onClose} className="md:hidden p-1.5 -ml-1.5 text-slate-500 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors" title={t("roadmap.backToChat")}><ChevronLeft className="w-5 h-5 rtl:rotate-180" /></button>
          <div className="p-2 bg-[#1D546D] text-white rounded-lg shadow-sm"><MapIcon className="w-4 h-4" /></div>
          <h2 className="font-semibold text-slate-800 text-sm tracking-tight truncate flex-1">{roadmapData.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3 py-1.5 text-slate-500 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors flex items-center gap-1.5 text-xs font-semibold border border-transparent" title={t("roadmap.sync")}><RefreshCcw className="w-3.5 h-3.5" /></button>
          {onToggleMaximize && <button onClick={onToggleMaximize} className="hidden md:flex p-1.5 text-slate-400 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors" title={isMaximized ? t("roadmap.restoreView") : t("roadmap.maximizeView")}>{isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}</button>}
          <button onClick={onClose} className="hidden md:flex p-1.5 text-slate-400 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors" title={t("roadmap.closeMap")}><X className="w-4 h-4" /></button>
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.4 }} className="flex-1 relative overflow-hidden bg-[#f8fafc]">
        {isGenerating ? (
          /* ─── Skeleton ─── */
          <div className="w-full h-full flex flex-col items-center justify-start pt-12 gap-0 overflow-hidden select-none">
            {/* Simulate 5 tiers of a flowchart skeleton */}
            {["w-40", "w-52", "w-36", "w-48", "w-44"].map((w, i) => (
              <div key={i} className="flex flex-col items-center">
                {i > 0 && (
                  <div className="w-0.5 h-8 bg-slate-200 animate-pulse" />
                )}
                <div
                  className={`${w} h-12 rounded-xl bg-slate-200 animate-pulse shadow-sm`}
                  style={{ animationDelay: `${i * 120}ms` }}
                />
              </div>
            ))}
            {/* Branch row */}
            <div className="w-0.5 h-8 bg-slate-200 animate-pulse" />
            <div className="flex items-start gap-6">
              {["w-32", "w-36", "w-28"].map((w, i) => (
                <div key={i} className="flex flex-col items-center">
                  <div className="w-0.5 h-4 bg-slate-200 animate-pulse" />
                  <div
                    className={`${w} h-11 rounded-xl bg-slate-200 animate-pulse shadow-sm`}
                    style={{ animationDelay: `${(i + 5) * 120}ms` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-10 text-[13px] font-medium text-slate-400 animate-pulse">
              Construction de votre roadmap...
            </p>
          </div>
        ) : (
          <ReactFlowProvider><FlowCanvas roadmapData={roadmapData} activeNodeId={activeNodeId} onNodeClick={onNodeClick} isMaximized={isMaximized} /></ReactFlowProvider>
        )}
        <div className={twMerge("absolute right-0 top-0 w-full sm:w-[320px] md:w-80 h-full bg-white shadow-[-8px_0_32px_-16px_rgba(0,0,0,0.12)] border-l border-slate-200 transform transition-transform duration-300 ease-in-out z-30 flex flex-col font-sans", activeNodeId ? "translate-x-0" : "translate-x-full")}>
          {activeNode ? (
            <div className="flex-1 flex flex-col h-full bg-white">
              <div className="flex items-center justify-between p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800 text-sm truncate pr-4">{activeNode.title}</h3>
                <button onClick={() => onNodeClick(activeNode)} className="p-1.5 shrink-0 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-hide">
                {activeNode.description && (
                  <p className="text-sm text-slate-600">{activeNode.description}</p>
                )}
                
                {activeNode.metadata && (
                  <div className="space-y-3">
                    {activeNode.metadata.diploma && (
                      <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">{t("roadmap.targetDiploma")}</p>
                        <p className="font-semibold text-slate-700 text-[13px]">{activeNode.metadata.diploma}</p>
                      </div>
                    )}
                    
                    {activeNode.metadata.duration && (
                      <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">Duration</p>
                        <p className="font-semibold text-slate-700 text-[13px]">{activeNode.metadata.duration}</p>
                      </div>
                    )}
                    
                    {activeNode.metadata.seuil && (
                      <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">Seuil</p>
                        <p className="font-semibold text-slate-700 text-[13px]">{activeNode.metadata.seuil}</p>
                      </div>
                    )}

                    {activeNode.metadata.bacTypes && activeNode.metadata.bacTypes.length > 0 && (
                      <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                        <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">Bac Types</p>
                        <p className="font-semibold text-slate-700 text-[13px]">{activeNode.metadata.bacTypes.join(", ")}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-sm font-medium text-slate-400 bg-[#fbfcfd] p-4 text-center">{t("roadmap.selectNode")}</div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
