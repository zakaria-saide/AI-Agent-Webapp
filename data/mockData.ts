import {
  ChatMessage,
  ChatSession,
  RoadmapData,
  SavedRoadmap,
} from "@/types/mowajih";

export const MOCK_SESSIONS: ChatSession[] = [
  { id: "conv_1", title: "Medicine: FMP vs FMD", date: new Date().toISOString() },
];

export const MOCK_SAVED_ROADMAPS: SavedRoadmap[] = [
  { id: "est_options", title: "EST Options", thumbnailUrl: "" },
];

export const MOCK_MESSAGES: ChatMessage[] = [];

export const MOCK_ROADMAP: RoadmapData = {
  id: "est_options",
  title: "EST Options",
  subtitle: "Pathways for Technology Studies",
  level: "Bac",
  domain: "Engineering & Technology",
  steps: [
    {
      id: "bac",
      type: "start",
      title: "Baccalaureat Scientifique",
      metadata: {
        diploma: "Bac SM/PC/SVT",
        duration: "3 years",
        bacTypes: ["Sciences Mathematiques", "Physique Chimie", "SVT"],
      },
    },
    {
      id: "cpge",
      type: "school",
      title: "CPGE",
      metadata: {
        diploma: "Classes Preparatoires",
        seuil: "16.00+",
        duration: "2 years",
        bacTypes: ["SM", "PC"],
      },
    },
    {
      id: "univ",
      type: "school",
      title: "Universite / FST",
      metadata: {
        diploma: "DEUG / DUT",
        seuil: "12.00+",
        duration: "2 years",
        bacTypes: ["SM", "PC", "SVT"],
      },
    },
    {
      id: "est",
      type: "school",
      title: "EST (Ecole Superieure de Technologie)",
      metadata: {
        diploma: "DUT",
        seuil: "14.50+",
        duration: "2 years",
        bacTypes: ["SM", "PC", "SVT", "STE", "STM"],
      },
    },
  ],
  links: [
    { id: "e1", source: "bac", target: "cpge", kind: "conditional" },
    { id: "e2", source: "bac", target: "univ", kind: "alternative" },
    { id: "e3", source: "bac", target: "est", kind: "recommended" },
  ],
};
