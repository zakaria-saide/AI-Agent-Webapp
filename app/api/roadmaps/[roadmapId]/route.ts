import { NextResponse } from "next/server";
import { getRoadmaps } from "@/lib/db";

export async function GET(req: Request, { params }: { params: { roadmapId: string } }) {
  try {
    const { roadmapId } = await params;
    const roadmap = await getRoadmaps().then(roadmaps => roadmaps.find(r => r.id === roadmapId));
    if (!roadmap) {
      return NextResponse.json({ error: "Roadmap not found" }, { status: 404 });
    }
    return NextResponse.json(roadmap);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch roadmap" }, { status: 500 });
  }
}
