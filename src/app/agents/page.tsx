import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import Sidebar from "@/components/dashboard/Sidebar";

import {
  Bot,
  Plus,
  Activity,
  ArrowUpRight,
  Calendar,
} from "lucide-react";

export default async function AgentsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const agents = await prisma.agent.findMany({
    where: {
      clerkUserId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">

      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

          <div>
            <h1 className="text-3xl font-bold">
              My Agents
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage all your intelligent AI agents.
            </p>
          </div>

          <Link
            href="/agents/new"
            className="inline-flex w-fit items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <Plus size={18} />
            Create Agent
          </Link>

        </div>

        {/* Agent Count */}
        <div className="mb-7 rounded-xl border border-white/10 bg-[#111827] p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
              <Bot size={23} />
            </div>

            <div>
              <p className="text-sm text-gray-400">
                Total Agents
              </p>

              <p className="text-2xl font-bold">
                {agents.length}
              </p>
            </div>
          </div>
        </div>

        {/* Agent List */}
        {agents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#111827] px-6 py-16 text-center">

            <Bot
              size={40}
              className="mx-auto mb-4 text-violet-400"
            />

            <h2 className="text-xl font-semibold">
              No Agents Created Yet
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Create your first AI agent to get started.
            </p>

            <Link
              href="/agents/new"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold hover:bg-violet-700"
            >
              <Plus size={18} />
              Create Your First Agent
            </Link>

          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

            {agents.map((agent) => {
              const isActive = agent.status === "ACTIVE";

              return (
                <div
                  key={agent.id}
                  className="rounded-xl border border-white/10 bg-[#111827] p-6 transition hover:border-violet-500/40"
                >

                  {/* Card Header */}
                  <div className="mb-5 flex items-center justify-between">

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                      <Bot size={25} />
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        isActive
                          ? "bg-green-500/10 text-green-400"
                          : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      {isActive ? "Active" : "Inactive"}
                    </span>

                  </div>

                  {/* Agent Information */}
                  <h2 className="text-lg font-semibold text-white">
                    {agent.name}
                  </h2>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-gray-400">
                    {agent.description || "No description available."}
                  </p>

                  {/* Statistics */}
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">

                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Activity size={16} className="text-violet-400" />
                      {agent.executions} executions
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Calendar size={14} />
                      {agent.createdAt.toLocaleDateString("en-IN")}
                    </div>

                  </div>

                  {/* View Details */}
                  <Link
                    href={`/agents/${agent.id}`}
                    className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-violet-500/30 px-4 py-3 text-sm font-semibold text-violet-400 transition hover:bg-violet-500/10"
                  >
                    View Details
                    <ArrowUpRight size={16} />
                  </Link>

                </div>
              );
            })}

          </div>
        )}

      </main>
    </div>
  );
}
