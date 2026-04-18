import { NextResponse } from "next/server";
import { getRoadmaps, saveRoadmaps } from "@/lib/db";

export async function GET() {
  try {
    const roadmaps = await getRoadmaps();
    // Return lightweight list
    const list = roadmaps.map(r => ({
      id: r.id,
      chatId: r.chatId,
      title: r.title,
      date: r.date
    }));
    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch roadmaps" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const roadmaps = await getRoadmaps();
    const newRoadmap = {
      id: crypto.randomUUID(),
      chatId: body.chatId,
      title: body.title || "Roadmap",
      date: new Date().toISOString(),
      data: body.data
    };
    roadmaps.unshift(newRoadmap);
    await saveRoadmaps(roadmaps);
    return NextResponse.json(newRoadmap);
  } catch (error) {
    return NextResponse.json({ error: "Failed to save roadmap" }, { status: 500 });
  }
}
