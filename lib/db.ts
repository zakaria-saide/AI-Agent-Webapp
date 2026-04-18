import fs from "fs/promises";
import path from "path";
import { Message } from "ai";
import { RoadmapData } from "@/types/mowajih";

export interface ChatSession {
  id: string;
  title: string;
  date: string;
  messages: Message[];
}

export interface SavedRoadmap {
  id: string;
  chatId: string;
  title: string;
  date: string;
  data: RoadmapData;
}

const getFilePath = (filename: string) => path.join(process.cwd(), "data", filename);

async function ensureFile(filePath: string, defaultContent: string = "[]") {
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, defaultContent, "utf-8");
  }
}

export async function getChats(): Promise<ChatSession[]> {
  const filePath = getFilePath("chats.json");
  await ensureFile(filePath);
  const data = await fs.readFile(filePath, "utf-8");
  return JSON.parse(data);
}

export async function saveChats(chats: ChatSession[]): Promise<void> {
  const filePath = getFilePath("chats.json");
  await fs.writeFile(filePath, JSON.stringify(chats, null, 2), "utf-8");
}

export async function getChatById(id: string): Promise<ChatSession | null> {
  const chats = await getChats();
  return chats.find((c) => c.id === id) || null;
}

export async function getRoadmaps(): Promise<SavedRoadmap[]> {
  const filePath = getFilePath("roadmaps.json");
  await ensureFile(filePath);
  const data = await fs.readFile(filePath, "utf-8");
  return JSON.parse(data);
}

export async function saveRoadmaps(roadmaps: SavedRoadmap[]): Promise<void> {
  const filePath = getFilePath("roadmaps.json");
  await fs.writeFile(filePath, JSON.stringify(roadmaps, null, 2), "utf-8");
}

export async function getRoadmapById(id: string): Promise<SavedRoadmap | null> {
  const roadmaps = await getRoadmaps();
  return roadmaps.find((r) => r.id === id) || null;
}
