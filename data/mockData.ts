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
  nodes: [
    {
      id: "bac",
      label: "Baccalaureat Scientifique",
      status: "completed",
      x: 50,
      y: 5,
      connections: ["cpge", "univ", "est"],
      details: {
        diploma: "Bac SM/PC/SVT",
        seuil: "N/A",
        duration: "3 years",
        bacTypes: ["Sciences Mathematiques", "Physique Chimie", "SVT"],
      },
    },
    {
      id: "cpge",
      label: "CPGE",
      status: "alternative",
      x: 20,
      y: 15,
      connections: ["cnc"],
      details: {
        diploma: "Classes Preparatoires",
        seuil: "16.00+",
        duration: "2 years",
        bacTypes: ["SM", "PC"],
      },
    },
    {
      id: "univ",
      label: "Universite / FST",
      status: "alternative",
      x: 80,
      y: 15,
      connections: ["licence_fond", "licence_pro_fst"],
      details: {
        diploma: "DEUG / DUT",
        seuil: "12.00+",
        duration: "2 years",
        bacTypes: ["SM", "PC", "SVT"],
      },
    },
    {
      id: "est",
      label: "EST (Ecole Superieure de Technologie)",
      status: "current",
      x: 50,
      y: 15,
      connections: ["dut_info", "dut_tm", "dut_ge"],
      details: {
        diploma: "DUT",
        seuil: "14.50+",
        duration: "2 years",
        bacTypes: ["SM", "PC", "SVT", "STE", "STM"],
      },
    },
  ],
};
