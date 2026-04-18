import { getRoadmapById } from "@/lib/db";
import { RoadmapPanel } from "@/components/roadmap/RoadmapPanel";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";

export default async function RoadmapPage({ params }: { params: { roadmapId: string } }) {
  const { roadmapId } = await params;
  const roadmap = await getRoadmapById(roadmapId);

  if (!roadmap) {
    redirect("/chat/new");
  }

  return (
    <div className="flex flex-col h-screen w-full bg-[#f8fafc]">
      <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Logo className="w-8 h-8" />
          <div>
            <h1 className="font-bold text-lg text-slate-800">{roadmap.title}</h1>
            <p className="text-sm text-slate-500">
              Generated on {new Date(roadmap.date).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
      <div className="flex-1 relative">
        <RoadmapPanel 
          roadmapData={roadmap.data} 
          onClose={() => {}} 
          activeNodeId={null} 
          onNodeClick={() => {}} 
          isMaximized={true} 
          onToggleMaximize={() => {}} 
          isGenerating={false} 
        />
      </div>
    </div>
  );
}
