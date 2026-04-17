"use client";

import "@xyflow/react/dist/style.css";
import dagre from "dagre";
import { ChevronLeft, GraduationCap, Map as MapIcon, Maximize2, Minimize2, Move, RefreshCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { motion } from "motion/react";
import { memo, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";
import { Background, BackgroundVariant, Edge, Handle, MiniMap, Node, Position, ReactFlow, ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { RoadmapData, RoadmapNodeData } from "@/types/mowajih";

interface RoadmapPanelProps {
  roadmapData: RoadmapData;
  onClose: () => void;
  activeNodeId: string | null;
  onNodeClick: (node: RoadmapNodeData) => void;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
}

const nodeWidth = 256;
const nodeHeight = 80;
const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = "TB") => {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, ranksep: 80, nodesep: 60 });
  nodes.forEach((n) => g.setNode(n.id, { width: nodeWidth, height: nodeHeight }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return {
    nodes: nodes.map((n) => {
      const p = g.node(n.id);
      return { ...n, targetPosition: Position.Top, sourcePosition: Position.Bottom, width: nodeWidth, height: nodeHeight, position: { x: p.x - nodeWidth / 2, y: p.y - nodeHeight / 2 } };
    }),
    edges,
  };
};

const CustomNode = memo(({ data }: { data: { node: RoadmapNodeData; isActive: boolean } }) => (
  <div className={twMerge("relative flex items-center gap-3.5 px-4 py-3 bg-white border rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.02)] cursor-pointer transition-all duration-200 w-64 group font-sans select-none", data.isActive ? "border-[#1D546D] shadow-[0_4px_16px_rgba(29,84,109,0.15)] ring-2 ring-[#1D546D]/20" : "border-slate-200 hover:border-[#1D546D]/40 hover:shadow-md")}>
    <Handle type="target" position={Position.Top} className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !top-[-5px]" />
    <div className={twMerge("p-2 rounded-lg flex-shrink-0 transition-colors border", data.isActive ? "bg-[#1D546D] text-white border-[#1D546D]" : "bg-white text-slate-500 border-slate-100 shadow-sm group-hover:text-[#1D546D]")}><GraduationCap className="w-4 h-4" /></div>
    <div className="flex-1 min-w-0">
      <p className={twMerge("font-semibold truncate text-[13px]", data.isActive ? "text-[#1D546D]" : "text-slate-800 group-hover:text-[#1D546D]")}>{data.node.label}</p>
      <p className="text-[11px] text-slate-500 mt-0.5 truncate font-medium">{data.node.details.diploma}</p>
    </div>
    <Handle type="source" position={Position.Bottom} className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !bottom-[-5px] !top-auto" />
  </div>
));
CustomNode.displayName = "CustomNode";

const nodeTypes = { custom: CustomNode };

function FlowCanvas({ roadmapData, activeNodeId, onNodeClick, isMaximized }: { roadmapData: RoadmapData; activeNodeId: string | null; onNodeClick: (node: RoadmapNodeData) => void; isMaximized: boolean }) {
  const { fitView, zoomIn, zoomOut } = useReactFlow();
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    const nodes: Node[] = roadmapData.nodes.map((n) => ({ id: n.id, type: "custom", data: { node: n, isActive: activeNodeId === n.id }, position: { x: 0, y: 0 } }));
    const edges: Edge[] = roadmapData.nodes.flatMap((n) => (n.connections || []).map((targetId) => ({ id: `${n.id}-${targetId}`, source: n.id, target: targetId, type: "smoothstep", animated: true, style: { stroke: "#cbd5e1", strokeWidth: 2 } })));
    return getLayoutedElements(nodes, edges);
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
      <ReactFlow nodes={layoutedNodes} edges={layoutedEdges} nodeTypes={nodeTypes} onNodeClick={(_, node) => onNodeClick(node.data.node as RoadmapNodeData)} nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} panOnScroll={false} zoomOnScroll minZoom={0.1} maxZoom={3}>
        <Background color="#cbd5e1" variant={BackgroundVariant.Dots} gap={40} size={1.5} />
        <MiniMap zoomable pannable position="bottom-left" style={{ width: 200, height: 150 }} className="bg-white border border-slate-200 rounded-lg shadow-sm !m-4" />
      </ReactFlow>
    </div>
  );
}

export function RoadmapPanel({ roadmapData, onClose, activeNodeId, onNodeClick, isMaximized = false, onToggleMaximize }: RoadmapPanelProps) {
  const { t } = useTranslation();
  const activeNode = roadmapData.nodes.find((n) => n.id === activeNodeId);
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
        <ReactFlowProvider><FlowCanvas roadmapData={roadmapData} activeNodeId={activeNodeId} onNodeClick={onNodeClick} isMaximized={isMaximized} /></ReactFlowProvider>
        <div className={twMerge("absolute right-0 top-0 w-full sm:w-[320px] md:w-80 h-full bg-white shadow-[-8px_0_32px_-16px_rgba(0,0,0,0.12)] border-l border-slate-200 transform transition-transform duration-300 ease-in-out z-30 flex flex-col font-sans", activeNodeId ? "translate-x-0" : "translate-x-full")}>
          {activeNode ? (
            <div className="flex-1 flex flex-col h-full bg-white">
              <div className="flex items-center justify-between p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800 text-sm truncate pr-4">{activeNode.label}</h3>
                <button onClick={() => onNodeClick(activeNode)} className="p-1.5 shrink-0 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-hide">
                <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">{t("roadmap.targetDiploma")}</p>
                  <p className="font-semibold text-slate-700 text-[13px]">{activeNode.details.diploma}</p>
                </div>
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
