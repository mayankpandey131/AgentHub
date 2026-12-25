
import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";

import {
  Bot,
  ArrowLeft,
  Activity,
  Clock,
  Cpu,
  FileText,
  Pencil,
} from "lucide-react";

import { prisma } from "@/lib/prisma";

import DeleteAgentButton from "@/components/agents/DeleteAgentButton";
import AgentStatusToggle from "@/components/agents/AgentStatusToggle";
import AgentExecutionPanel from "@/components/agents/AgentExecutionPanel";
import ExecutionHistory from "@/components/agents/ExecutionHistory";

interface AgentDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AgentDetailsPage({
  params,
}: AgentDetailsPageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const { id } = await params;

  // Fetch agent belonging to current user
  const agent = await prisma.agent.findFirst({
    where: {
      id,
      clerkUserId: userId,
    },
  });

  if (!agent) {
    notFound();
  }

  // Fetch latest 10 executions
  const executionHistory = await prisma.agentExecution.findMany({
    where: {
      agentId: agent.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 10,
  });

  const isActive = agent.status === "ACTIVE";

  // Convert Date objects into serializable strings
  const formattedHistory = executionHistory.map((execution) => ({
    id: execution.id,
    task: execution.task,
    response: execution.response,
    status: execution.status,
    createdAt: execution.createdAt.toISOString(),
  }));

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">

      <div className="mx-auto max-w-5xl">

        {/* Back Button */}

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        {/* Agent Header */}

        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Bot size={30} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                {agent.name}
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Agent Details
              </p>
            </div>

          </div>

          {/* Action Buttons */}

          <div className="flex flex-wrap items-center gap-3">

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isActive
                  ? "bg-green-500/10 text-green-400"
                  : "bg-slate-500/10 text-slate-400"
              }`}
            >
              {isActive ? "ACTIVE" : "INACTIVE"}
            </span>

            <Link
              href={`/agents/${agent.id}/edit`}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium transition hover:bg-slate-800"
            >
              <Pencil size={15} />
              Edit
            </Link>

            <AgentStatusToggle
              agentId={agent.id}
              currentStatus={agent.status}
            />

            <DeleteAgentButton
              agentId={agent.id}
              agentName={agent.name}
            />

          </div>

        </div>

        {/* Agent Information */}

        <div className="grid gap-5 md:grid-cols-2">

          {/* Description */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <div className="mb-4 flex items-center gap-3">
              <FileText className="text-indigo-400" size={20} />

              <h2 className="text-lg font-semibold">
                Description
              </h2>
            </div>

            <p className="text-sm leading-7 text-slate-400">
              {agent.description || "No description provided."}
            </p>

          </div>

          {/* Model */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <div className="mb-4 flex items-center gap-3">
              <Cpu className="text-indigo-400" size={20} />

              <h2 className="text-lg font-semibold">
                Model Configuration
              </h2>
            </div>

            <p className="text-sm text-slate-400">
              Selected Model
            </p>

            <p className="mt-2 font-medium">
              {agent.model}
            </p>

          </div>

          {/* Executions */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <div className="mb-4 flex items-center gap-3">
              <Activity className="text-indigo-400" size={20} />

              <h2 className="text-lg font-semibold">
                Total Executions
              </h2>
            </div>

            <p className="text-3xl font-bold">
              {agent.executions}
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Total recorded executions
            </p>

          </div>

          {/* Created Date */}

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <div className="mb-4 flex items-center gap-3">
              <Clock className="text-indigo-400" size={20} />

              <h2 className="text-lg font-semibold">
                Created At
              </h2>
            </div>

            <p className="font-medium">
              {agent.createdAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Last updated:{" "}
              {agent.updatedAt.toLocaleDateString("en-IN")}
            </p>

          </div>

        </div>

        {/* System Prompt */}

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900 p-6">

          <div className="mb-4 flex items-center gap-3">
            <Bot className="text-indigo-400" size={20} />

            <h2 className="text-lg font-semibold">
              System Prompt
            </h2>
          </div>

          <div className="whitespace-pre-wrap rounded-lg bg-slate-950 p-4 text-sm leading-7 text-slate-300">
            {agent.systemPrompt}
          </div>

        </div>

        {/* Execute Agent */}

        <AgentExecutionPanel
          agentId={agent.id}
          agentName={agent.name}
          currentStatus={agent.status}
        />

        {/* Execution History */}

        <ExecutionHistory
  agentId={agent.id}
  executions={formattedHistory}
/>
      </div>

    </main>
  );
}
