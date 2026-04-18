import dagre from "dagre";
import { Node, Edge, Position } from "@xyflow/react";
import { RoadmapData, SemanticRoadmapStep } from "@/types/mowajih";

const nodeWidth = 260;
const nodeHeight = 90;

export function transformSemanticToFlow(data: RoadmapData) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  // 1. Convert steps to React Flow nodes
  data.steps.forEach((step) => {
    nodes.push({
      id: step.id,
      type: step.type, // Maps directly to custom node types (e.g. "school", "decision")
      data: {
        step,
      },
      position: { x: 0, y: 0 }, // Assigned by dagre later
    });
  });

  // 2. Convert links to React Flow edges
  data.links.forEach((link) => {
    edges.push({
      id: link.id,
      source: link.source,
      target: link.target,
      label: link.label,
      type: "smoothstep",
      animated: link.kind === "recommended" || link.kind === "conditional",
      style: {
        stroke: link.kind === "alternative" ? "#94a3b8" : "#cbd5e1",
        strokeWidth: 2,
        strokeDasharray: link.kind === "alternative" ? "5 5" : "none",
      },
    });
  });

  // 3. Apply Dagre Layout
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "TB", ranksep: 80, nodesep: 60 });

  nodes.forEach((n) => g.setNode(n.id, { width: nodeWidth, height: nodeHeight }));
  edges.forEach((e) => g.setEdge(e.source, e.target));

  dagre.layout(g);

  const layoutedNodes = nodes.map((n) => {
    const p = g.node(n.id);
    return {
      ...n,
      targetPosition: Position.Top,
      sourcePosition: Position.Bottom,
      width: nodeWidth,
      height: nodeHeight,
      position: { x: p.x - nodeWidth / 2, y: p.y - nodeHeight / 2 },
    };
  });

  return { nodes: layoutedNodes, edges };
}
