import { NextResponse } from "next/server";
import { getChats, saveChats } from "@/lib/db";

export async function GET(req: Request, { params }: { params: { chatId: string } }) {
  try {
    const { chatId } = await params;
    const chat = await getChats().then(chats => chats.find(c => c.id === chatId));
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    return NextResponse.json(chat);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch chat" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: { chatId: string } }) {
  try {
    const { chatId } = await params;
    const body = await req.json();
    const chats = await getChats();
    const chatIndex = chats.findIndex(c => c.id === chatId);
    
    if (chatIndex === -1) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }
    
    const updatedChat = { ...chats[chatIndex], ...body };
    chats[chatIndex] = updatedChat;
    await saveChats(chats);
    
    return NextResponse.json(updatedChat);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update chat" }, { status: 500 });
  }
}
