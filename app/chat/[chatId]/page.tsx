import { MowajihApp } from "@/components/MowajihApp";
import { getChatById } from "@/lib/db";
import { redirect } from "next/navigation";

export default async function ChatPage({ params }: { params: { chatId: string } }) {
  const { chatId } = await params;
  let initialMessages = [];
  
  if (chatId !== "new") {
    const chat = await getChatById(chatId);
    if (!chat) {
      // Handle 404 or redirect to new
      redirect("/chat/new");
    }
    initialMessages = chat.messages || [];
  }

  return <MowajihApp chatId={chatId} initialMessages={initialMessages} />;
}
