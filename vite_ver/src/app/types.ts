export type MessageType = 'text' | 'button_group' | 'widget';
export type Sender = 'user' | 'ai';

export interface ChatMessage {
  id: string;
  sender: Sender;
  type: MessageType;
  text: string;
  options?: string[]; // For interactive buttons
  roadmapId?: string; // For the artifact widget
}

export interface ChatSession {
  id: string;
  title: string;
  date: string;
}

export interface SavedRoadmap {
  id: string;
  title: string;
  thumbnailUrl: string; // Fake URL or placeholder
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
  status: 'completed' | 'current' | 'future' | 'alternative';
  details: RoadmapNodeDetails;
  x?: number; // Logical positioning 0-100
  y?: number; // Logical positioning 0-100
  connections?: string[]; // IDs of children to connect to
}

export interface RoadmapData {
  id: string;
  title: string;
  nodes: RoadmapNodeData[];
}
