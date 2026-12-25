
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import ExecutionsTable from "@/components/agents/ExecutionsTable";

import { Activity, ArrowLeft } from "lucide-react";

export default async function ExecutionsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // Fetch all executions belonging to the logged-in user's agents
  const executions = await prisma.agentExecution.findMany({
    where: {
      agent: {
        clerkUserId: userId,
      },
    },
    include: {
      agent: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // Convert Date objects into strings for the client component
  const formattedExecutions = executions.map((execution) => ({
    id: execution.id,
    agentId: execution.agentId,
    agentName: execution.agent.name,
    task: execution.task,
    response: execution.response,
    status: execution.status,
    createdAt: execution.createdAt.toISOString(),
  }));

  return (
    <main className="min-h-screen bg-[#0B1120] px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <div className="mb-8 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <Activity size={28} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              All Executions
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Monitor and manage executions across all your AI agents.
            </p>
          </div>
        </div>

        <ExecutionsTable executions={formattedExecutions} />
      </div>
    </main>
  );
}
