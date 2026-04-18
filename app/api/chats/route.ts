import { NextResponse } from "next/server";
import { getChats, saveChats } from "@/lib/db";

export async function GET() {
  try {
    const chats = await getChats();
    // Return chats without the full messages array to save bandwidth on the list view
    const list = chats.map(c => ({ id: c.id, title: c.title, date: c.date }));
    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch chats" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const chats = await getChats();
    const newChat = {
      id: crypto.randomUUID(),
      title: "Nouvelle discussion",
      date: new Date().toISOString(),
      messages: []
    };
    chats.unshift(newChat); // add to beginning
    await saveChats(chats);
    return NextResponse.json(newChat);
  } catch (error) {
    return NextResponse.json({ error: "Failed to create chat" }, { status: 500 });
  }
}
