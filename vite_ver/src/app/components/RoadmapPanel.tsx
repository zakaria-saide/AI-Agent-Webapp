import React, { useMemo, useEffect, useState, memo, useRef } from 'react';
import { X, Map as MapIcon, RefreshCcw, GraduationCap, ChevronLeft, Maximize2, Minimize2, ZoomIn, ZoomOut, Move } from 'lucide-react';
import { RoadmapData, RoadmapNodeData } from '../types';
import { twMerge } from 'tailwind-merge';
import { motion } from 'motion/react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  Node,
  Edge,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  MiniMap
} from '@xyflow/react';
import dagre from 'dagre';
import '@xyflow/react/dist/style.css';

import { useTranslation } from 'react-i18next';

interface RoadmapPanelProps {
  roadmapData: RoadmapData;
  onClose: () => void;
  activeNodeId: string | null;
  onNodeClick: (node: RoadmapNodeData) => void;
  isMaximized?: boolean;
  onToggleMaximize?: () => void;
}

// -----------------------
// Layout Logic using Dagre
// -----------------------
const nodeWidth = 256;
const nodeHeight = 80;

const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'TB') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({ rankdir: direction, ranksep: 80, nodesep: 60 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      targetPosition: Position.Top,
      sourcePosition: Position.Bottom,
      // Provide explicit width and height for React Flow MiniMap rendering
      width: nodeWidth,
      height: nodeHeight,
      // Center the node
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return { nodes: newNodes, edges };
};

// -----------------------
// Custom Node Component
// -----------------------
const CustomNode = memo(({ data }: { data: { node: RoadmapNodeData; isActive: boolean } }) => {
  const { node, isActive } = data;
  
  return (
    <div
      className={twMerge(
        "relative flex items-center gap-3.5 px-4 py-3 bg-white border rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.02)] cursor-pointer transition-all duration-200 w-64 group font-sans select-none",
        isActive 
          ? "border-[#1D546D] shadow-[0_4px_16px_rgba(29,84,109,0.15)] ring-2 ring-[#1D546D]/20" 
          : "border-slate-200 hover:border-[#1D546D]/40 hover:shadow-md",
        node.status === 'completed' ? "bg-slate-50 border-slate-200 opacity-80" : "",
        node.status === 'alternative' ? "bg-[#fbfcfd] border-slate-200 border-dashed" : ""
      )}
    >
      <Handle 
        type="target" 
        position={Position.Top} 
        className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !top-[-5px]" 
      />
      
      <div className={twMerge(
        "p-2 rounded-lg flex-shrink-0 transition-colors border",
        isActive 
          ? "bg-[#1D546D] text-white border-[#1D546D]" 
          : "bg-white text-slate-500 border-slate-100 shadow-sm group-hover:text-[#1D546D]",
        node.status === 'completed' && !isActive ? "bg-slate-100 text-slate-400 border-transparent" : "",
        node.status === 'alternative' && !isActive ? "bg-slate-50 text-slate-500 border-slate-200" : ""
      )}>
        <GraduationCap className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={twMerge(
          "font-semibold truncate text-[13px]",
          isActive ? "text-[#1D546D]" : "text-slate-800 group-hover:text-[#1D546D]"
        )}>
          {node.label}
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5 truncate font-medium">
          {node.details.diploma}
        </p>
      </div>

      <Handle 
        type="source" 
        position={Position.Bottom} 
        className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !bottom-[-5px] !top-auto" 
      />
    </div>
  );
});

const nodeTypes = {
  custom: CustomNode,
};

// -----------------------
// React Flow Sub-component
// -----------------------
function FlowCanvas({ 
  roadmapData, 
  activeNodeId, 
  onNodeClick,
  isMaximized
}: { 
  roadmapData: RoadmapData; 
  activeNodeId: string | null; 
  onNodeClick: (node: RoadmapNodeData) => void;
  isMaximized: boolean;
}) {
  const { t } = useTranslation();
  const { fitView, zoomIn, zoomOut, getViewport, setViewport } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep map centered during resize
  useEffect(() => {
    if (!containerRef.current) return;
    
    let prevWidth = containerRef.current.offsetWidth;
    let prevHeight = containerRef.current.offsetHeight;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        
        // Prevent reaction to micro-jitters
        if (Math.abs(newWidth - prevWidth) > 1 || Math.abs(newHeight - prevHeight) > 1) {
          const { x, y, zoom } = getViewport();
          
          // Calculate current map center coordinate
          const centerX = (prevWidth / 2 - x) / zoom;
          const centerY = (prevHeight / 2 - y) / zoom;
          
          // Calculate new X, Y translation to keep that coordinate centered
          const newX = newWidth / 2 - centerX * zoom;
          const newY = newHeight / 2 - centerY * zoom;
          
          setViewport({ x: newX, y: newY, zoom });
          
          prevWidth = newWidth;
          prevHeight = newHeight;
        }
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [getViewport, setViewport]);

  const { layoutedNodes, layoutedEdges } = useMemo(() => {
    const initialNodes: Node[] = roadmapData.nodes.map(n => ({
      id: n.id,
      type: 'custom',
      data: { node: n, isActive: activeNodeId === n.id },
      position: { x: 0, y: 0 } // overwritten by dagre
    }));

    const initialEdges: Edge[] = roadmapData.nodes.flatMap(n => 
      (n.connections || []).map(targetId => ({
        id: `${n.id}-${targetId}`,
        source: n.id,
        target: targetId,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#cbd5e1', strokeWidth: 2 }
      }))
    );

    const { nodes, edges } = getLayoutedElements(initialNodes, initialEdges);
    return { layoutedNodes: nodes, layoutedEdges: edges };
  }, [roadmapData, activeNodeId]);

  // Fit view automatically only when a new roadmap loads or maximized state changes
  useEffect(() => {
    // We use a longer timeout (300ms) to allow the sidebar transition to complete
    const timeout = setTimeout(() => {
      fitView({ padding: 0.2, duration: 800 });
    }, 300);
    return () => clearTimeout(timeout);
  }, [roadmapData.id, isMaximized, fitView]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {/* Custom Zoom Controls (Top Right) */}
      <div className="absolute top-4 right-4 z-20 flex flex-col bg-white shadow-sm border border-slate-200 rounded-lg overflow-hidden">
        <button
          onClick={() => zoomIn({ duration: 300 })}
          className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors border-b border-slate-100"
          title={t('roadmap.zoomIn', 'Zoom In')}
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => fitView({ duration: 300, padding: 0.2 })}
          className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors border-b border-slate-100"
          title={t('roadmap.recenter', 'Recenter')}
        >
          <Move className="w-4 h-4" />
        </button>
        <button
          onClick={() => zoomOut({ duration: 300 })}
          className="p-2 text-slate-500 hover:text-[#1D546D] hover:bg-slate-50 transition-colors"
          title={t('roadmap.zoomOut', 'Zoom Out')}
        >
          <ZoomOut className="w-4 h-4" />
        </button>
      </div>

      <ReactFlow
        nodes={layoutedNodes}
        edges={layoutedEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => {
          onNodeClick(node.data.node as RoadmapNodeData);
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnScroll={false}
        zoomOnScroll={true}
        minZoom={0.1}
        maxZoom={3}
      >
        <Background 
          color="#cbd5e1" 
          variant={BackgroundVariant.Dots} 
          gap={40} 
          size={1.5} 
        />
        <MiniMap 
          zoomable
          pannable
          nodeColor={(node) => {
            const data = node.data as { isActive?: boolean; node?: RoadmapNodeData };
            if (data.isActive) return '#1D546D';
            if (data.node?.status === 'completed') return '#64748b'; // slightly darker gray for completed
            if (data.node?.status === 'alternative') return '#94a3b8';
            return '#94a3b8';
          }}
          nodeStrokeColor={(node) => {
            const data = node.data as { isActive?: boolean; node?: RoadmapNodeData };
            if (data.isActive) return '#1D546D';
            return '#e2e8f0';
          }}
          nodeStrokeWidth={2}
          nodeBorderRadius={8}
          maskColor="rgba(248, 250, 252, 0.7)"
          position="bottom-right"
          style={{ width: 200, height: 150 }}
          className="bg-white border border-slate-200 rounded-lg shadow-sm !m-4"
        />
      </ReactFlow>
    </div>
  );
}

// -----------------------
// Main Panel Component
// -----------------------
export function RoadmapPanel({
  roadmapData,
  onClose,
  activeNodeId,
  onNodeClick,
  isMaximized = false,
  onToggleMaximize,
}: RoadmapPanelProps) {
  const { t } = useTranslation();
  const activeNode = roadmapData.nodes.find((n) => n.id === activeNodeId);

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] w-full relative overflow-hidden">
      {/* Top Bar */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="flex items-center justify-between px-5 py-4 bg-white/90 backdrop-blur-md border-b border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-20 shrink-0"
      >
        <div className="flex items-center gap-3 w-full">
           <button
            onClick={onClose}
            className="md:hidden p-1.5 -ml-1.5 rtl:-ml-0 rtl:-mr-1.5 text-slate-500 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors"
            title={t('roadmap.backToChat', 'Back to Chat')}
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="p-2 bg-[#1D546D] text-white rounded-lg shadow-sm">
            <MapIcon className="w-4 h-4" />
          </div>
          <h2 className="font-semibold text-slate-800 text-sm tracking-tight truncate flex-1">
            {roadmapData.title}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-1.5 text-slate-500 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors flex items-center gap-1.5 text-xs font-semibold border border-transparent"
            title={t('roadmap.sync', 'Refresh Data')}
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('roadmap.sync', 'Sync')}</span>
          </button>
          <div className="hidden md:block w-px h-4 bg-slate-200 mx-1"></div>
          
          {onToggleMaximize && (
            <button
              onClick={onToggleMaximize}
              className="hidden md:flex p-1.5 text-slate-400 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors"
              title={isMaximized ? t('roadmap.restoreView', 'Restore view') : t('roadmap.maximizeView', 'Maximize view')}
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={onClose}
            className="hidden md:flex p-1.5 text-slate-400 hover:text-[#1D546D] hover:bg-[#1D546D]/10 rounded-md transition-colors"
            title={t('roadmap.closeMap', 'Close Map')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      {/* React Flow Canvas Area */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="flex-1 relative overflow-hidden bg-[#f8fafc]"
      >
        <ReactFlowProvider>
          <FlowCanvas 
            roadmapData={roadmapData}
            activeNodeId={activeNodeId}
            onNodeClick={onNodeClick}
            isMaximized={isMaximized}
          />
        </ReactFlowProvider>
      </motion.div>

      {/* Node Details Sliding Sidebar (Desktop right side, Mobile bottom sheet) */}
      <div
        className={twMerge(
          "absolute rtl:left-0 rtl:right-auto right-0 bottom-0 md:top-[60px] w-full md:w-80 bg-white shadow-[0_-8px_32px_-16px_rgba(0,0,0,0.12)] md:shadow-[-4px_0_24px_-12px_rgba(0,0,0,0.1)] rtl:md:shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)] border-t md:border-t-0 md:border-l rtl:md:border-l-0 rtl:md:border-r border-slate-200 transform transition-transform duration-300 ease-in-out z-30 flex flex-col max-h-[70vh] md:max-h-[calc(100vh-60px)] font-sans",
          activeNodeId ? "translate-y-0 md:translate-y-0 md:translate-x-0" : "translate-y-full md:translate-y-0 md:translate-x-full rtl:md:-translate-x-full"
        )}
      >
        {activeNode ? (
          <>
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-10 shrink-0">
              <h3 className="font-semibold text-slate-800 text-sm tracking-tight">{activeNode.label}</h3>
              <button
                onClick={() => onNodeClick(activeNode)}
                className="p-1.5 -mr-1.5 rtl:-mr-0 rtl:-ml-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              
              <div className="space-y-3">
                <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-semibold text-[#1D546D]/60 uppercase tracking-widest mb-1.5">{t('roadmap.targetDiploma', 'Target Diploma')}</p>
                  <p className="font-semibold text-slate-700 text-[13px]">{activeNode.details.diploma}</p>
                </div>

                <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/60 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 rtl:left-auto rtl:right-0 w-1 h-full bg-[#1D546D] rounded-l-xl rtl:rounded-l-none rtl:rounded-r-xl"></div>
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-1.5 mx-1">{t('roadmap.requiredSeuil', 'Required Seuil')}</p>
                  <p className="font-bold text-slate-900 text-sm mx-1">{activeNode.details.seuil}</p>
                </div>

                <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-1.5">{t('roadmap.duration', 'Duration')}</p>
                  <p className="font-medium text-slate-600 text-[13px]">{activeNode.details.duration}</p>
                </div>

                <div className="bg-[#fbfcfd] p-3.5 rounded-xl border border-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest mb-2.5">{t('roadmap.eligibleBacTypes', 'Eligible Bac Types')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeNode.details.bacTypes.map((bac, idx) => (
                      <span key={idx} className="px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded-[6px] text-[11px] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                        {bac}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-sm font-medium text-slate-400 bg-[#fbfcfd] p-4 text-center">
            {t('roadmap.selectNode', 'Select a node to view details')}
          </div>
        )}
      </div>
    </div>
  );
}