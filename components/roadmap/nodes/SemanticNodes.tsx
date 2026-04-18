import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { twMerge } from "tailwind-merge";
import { GraduationCap, MapPin, Split, FileText, Settings, Trophy, Info, Flag } from "lucide-react";
import { SemanticRoadmapStep } from "@/types/mowajih";

interface NodeProps {
  data: {
    step: SemanticRoadmapStep;
    isActive: boolean;
  };
}

const getIconForType = (type: string) => {
  switch (type) {
    case "start": return Flag;
    case "decision": return Split;
    case "school": return GraduationCap;
    case "requirement": return FileText;
    case "process": return Settings;
    case "outcome": return Trophy;
    case "info": return Info;
    default: return MapPin;
  }
};

const getColorsForType = (type: string, isActive: boolean) => {
  if (isActive) return "bg-[#1D546D] text-white border-[#1D546D]";
  
  switch (type) {
    case "start": return "bg-emerald-50 text-emerald-600 border-emerald-100 group-hover:text-emerald-700";
    case "decision": return "bg-amber-50 text-amber-600 border-amber-100 group-hover:text-amber-700";
    case "school": return "bg-blue-50 text-blue-600 border-blue-100 group-hover:text-blue-700";
    case "requirement": return "bg-rose-50 text-rose-600 border-rose-100 group-hover:text-rose-700";
    case "process": return "bg-slate-50 text-slate-600 border-slate-200 group-hover:text-slate-700";
    case "outcome": return "bg-indigo-50 text-indigo-600 border-indigo-100 group-hover:text-indigo-700";
    case "info":
    default: return "bg-white text-slate-500 border-slate-100 group-hover:text-[#1D546D]";
  }
};

export const SemanticNode = memo(({ data }: NodeProps) => {
  const { step, isActive } = data;
  const Icon = getIconForType(step.type);
  const colorClasses = getColorsForType(step.type, isActive);

  return (
    <div className={twMerge(
      "relative flex items-center gap-3.5 px-4 py-3 bg-white border rounded-xl shadow-[0_1px_4px_rgba(0,0,0,0.02)] cursor-pointer transition-all duration-200 w-64 group font-sans select-none",
      isActive
        ? "border-[#1D546D] shadow-[0_4px_16px_rgba(29,84,109,0.15)] ring-2 ring-[#1D546D]/20"
        : "border-slate-200 hover:border-[#1D546D]/40 hover:shadow-md"
    )}>
      {/* Top Handle (Target) */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !top-[-5px]"
      />

      <div className={twMerge("p-2 rounded-lg flex-shrink-0 transition-colors border shadow-sm", colorClasses)}>
        <Icon className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0">
        <p className={twMerge(
          "font-semibold truncate text-[13px]",
          isActive ? "text-[#1D546D]" : "text-slate-800 group-hover:text-[#1D546D]"
        )}>
          {step.title}
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5 truncate font-medium">
          {step.metadata?.diploma || step.metadata?.badge || step.type.toUpperCase()}
        </p>
      </div>

      {/* Bottom Handle (Source) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-800 !w-2.5 !h-2.5 !border-2 !border-white !bottom-[-5px] !top-auto"
      />
    </div>
  );
});

SemanticNode.displayName = "SemanticNode";

// Export standard node types mapping for React Flow
export const semanticNodeTypes = {
  start: SemanticNode,
  decision: SemanticNode,
  school: SemanticNode,
  requirement: SemanticNode,
  process: SemanticNode,
  outcome: SemanticNode,
  info: SemanticNode,
};
