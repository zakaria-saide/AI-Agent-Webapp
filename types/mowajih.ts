export type MessageType = "text" | "button_group" | "widget";
export type Sender = "user" | "ai";

export interface ChatMessage {
  id: string;
  sender: Sender;
  type: MessageType;
  text: string;
  options?: string[];
  roadmapId?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  date: string;
}

export interface SavedRoadmap {
  id: string;
  title: string;
  thumbnailUrl: string;
}

export type SemanticStepType = "start" | "decision" | "school" | "requirement" | "process" | "outcome" | "info";

export interface SemanticRoadmapStep {
  id: string;
  type: SemanticStepType;
  title: string;
  description?: string;
  parentId?: string | null;
  groupId?: string | null;
  metadata?: {
    badge?: string;
    city?: string;
    duration?: string;
    schoolType?: string;
    tags?: string[];
    highlight?: boolean;
    // preserving fields for backward compatibility with the existing sidebar UI if needed:
    diploma?: string;
    seuil?: string;
    bacTypes?: string[];
  };
}

export interface SemanticRoadmapLink {
  id: string;
  source: string;
  target: string;
  label?: string;
  kind?: "default" | "conditional" | "alternative" | "recommended";
}

export interface RoadmapData {
  id: string;
  title: string;
  subtitle?: string;
  level?: string;
  domain?: string;
  steps: SemanticRoadmapStep[];
  links: SemanticRoadmapLink[];
}
