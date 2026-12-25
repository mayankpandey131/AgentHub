
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import Sidebar from "@/components/dashboard/Sidebar";
import AgentScheduleManager from "@/components/dashboard/AgentScheduleManager";

export const dynamic = "force-dynamic";

export default async function SchedulesPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const agents = await prisma.agent.findMany({
    where: {
      clerkUserId: userId,
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      provider: true,
      model: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">
        <AgentScheduleManager agents={agents} />
      </main>
    </div>
  );
}
