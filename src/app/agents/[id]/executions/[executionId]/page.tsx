
import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";

import {
  ArrowLeft,
  Bot,
  Activity,
  Clock,
  FileText,
  Calendar,
  CheckCircle,
  XCircle,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { prisma } from "@/lib/prisma";

import CopyResponseButton from "@/components/agents/CopyResponseButton";

interface ExecutionDetailPageProps {
  params: Promise<{
    id: string;
    executionId: string;
  }>;
}

export default async function ExecutionDetailPage({
  params,
}: ExecutionDetailPageProps) {
  // 1. Authenticate user
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 2. Get route parameters
  const { id, executionId } = await params;

  // 3. Verify agent belongs to logged-in user
  const agent = await prisma.agent.findFirst({
    where: {
      id,
      clerkUserId: userId,
    },
  });

  if (!agent) {
    notFound();
  }

  // 4. Find execution belonging to this agent
  const execution = await prisma.agentExecution.findFirst({
    where: {
      id: executionId,
      agentId: agent.id,
    },
  });

  if (!execution) {
    notFound();
  }

  const isSuccess = execution.status === "SUCCESS";

  return (
    <main className="min-h-screen bg-[#0B1120] px-6 py-10 text-white">

      <div className="mx-auto max-w-5xl">

        {/* Back Navigation */}

        <Link
          href={`/agents/${agent.id}`}
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Agent
        </Link>

        {/* Page Header */}

        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Activity size={28} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                Execution Details
              </h1>

              <p className="mt-2 text-sm text-gray-400">
                Detailed information about this AI execution.
              </p>
            </div>

          </div>

          <span
            className={`flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
              isSuccess
                ? "bg-green-500/10 text-green-400"
                : "bg-red-500/10 text-red-400"
            }`}
          >
            {isSuccess ? (
              <CheckCircle size={16} />
            ) : (
              <XCircle size={16} />
            )}

            {execution.status}
          </span>

        </div>

        {/* Execution Information */}

        <div className="mb-6 grid gap-5 sm:grid-cols-2">

          {/* Agent */}

          <div className="rounded-xl border border-white/10 bg-[#111827] p-5">

            <div className="mb-3 flex items-center gap-3">
              <Bot size={20} className="text-violet-400" />

              <h2 className="font-semibold">
                Agent
              </h2>
            </div>

            <p className="text-lg font-medium">
              {agent.name}
            </p>

            <Link
              href={`/agents/${agent.id}`}
              className="mt-2 inline-block text-sm text-violet-400 hover:text-violet-300"
            >
              View Agent Details →
            </Link>

          </div>

          {/* Execution Date */}

          <div className="rounded-xl border border-white/10 bg-[#111827] p-5">

            <div className="mb-3 flex items-center gap-3">
              <Calendar size={20} className="text-violet-400" />

              <h2 className="font-semibold">
                Execution Date
              </h2>
            </div>

            <p className="text-lg font-medium">
              {execution.createdAt.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>

            <p className="mt-2 flex items-center gap-2 text-sm text-gray-400">
              <Clock size={14} />

              {execution.createdAt.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>

          </div>

        </div>

        {/* User Task */}

        <section className="mb-6 rounded-xl border border-white/10 bg-[#111827] p-6">

          <div className="mb-5 flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
              <FileText size={21} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                User Task
              </h2>

              <p className="text-sm text-gray-400">
                Task submitted to the AI agent
              </p>
            </div>

          </div>

          <div className="whitespace-pre-wrap rounded-lg border border-white/5 bg-[#0B1120] p-5 text-sm leading-7 text-gray-300">
            {execution.task}
          </div>

        </section>

        {/* AI Response */}

        <section className="rounded-xl border border-violet-500/20 bg-[#111827] p-6">

          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                <Bot size={22} />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  AI Response
                </h2>

                <p className="text-sm text-gray-400">
                  Generated response from your agent
                </p>
              </div>

            </div>

            <CopyResponseButton
              response={execution.response}
            />

          </div>

          <div className="rounded-lg border border-white/5 bg-[#0B1120] p-5">

            <div className="prose prose-invert prose-sm max-w-none
              prose-headings:text-white
              prose-p:text-gray-300
              prose-strong:text-white
              prose-li:text-gray-300
              prose-a:text-violet-400
              prose-th:text-white
              prose-td:text-gray-300
              prose-pre:bg-[#111827]
              prose-code:text-violet-300
              prose-table:block prose-table:overflow-x-auto
            ">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {execution.response}
              </ReactMarkdown>
            </div>

          </div>

        </section>

      </div>

    </main>
  );
}
