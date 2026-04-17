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

export interface RoadmapNodeDetails {
  diploma: string;
  seuil: string;
  duration: string;
  bacTypes: string[];
}

export interface RoadmapNodeData {
  id: string;
  label: string;
  status: "completed" | "current" | "future" | "alternative";
  details: RoadmapNodeDetails;
  x?: number;
  y?: number;
  connections?: string[];
}

export interface RoadmapData {
  id: string;
  title: string;
  nodes: RoadmapNodeData[];
}
