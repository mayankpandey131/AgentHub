
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import {
  Bot,
  Activity,
  Play,
  CheckCircle,
  Plus,
  ArrowUpRight,
  Clock,
  ChevronRight,
} from "lucide-react";

import { prisma } from "@/lib/prisma";

import Sidebar from "@/components/dashboard/Sidebar";
import Header from "@/components/dashboard/Header";
import StatCard from "@/components/dashboard/StatCard";
import AgentCard from "@/components/dashboard/AgentCard";

export default async function Home() {
  // 1. Authenticate user
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 2. Fetch all agents belonging to logged-in user
  const agents = await prisma.agent.findMany({
    where: {
      clerkUserId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // 3. Get agent IDs
  const agentIds = agents.map((agent) => agent.id);

  // 4. Fetch execution statistics and recent activity
  const [totalExecutions, successfulExecutions, recentExecutions] =
    agentIds.length > 0
      ? await Promise.all([
          prisma.agentExecution.count({
            where: {
              agentId: {
                in: agentIds,
              },
            },
          }),

          prisma.agentExecution.count({
            where: {
              agentId: {
                in: agentIds,
              },
              status: "SUCCESS",
            },
          }),

          prisma.agentExecution.findMany({
            where: {
              agentId: {
                in: agentIds,
              },
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 5,
            include: {
              agent: {
                select: {
                  name: true,
                },
              },
            },
          }),
        ])
      : [0, 0, []];

  // 5. Calculate dashboard statistics
  const totalAgents = agents.length;

  const activeAgents = agents.filter(
    (agent) => agent.status === "ACTIVE"
  ).length;

  const successRate =
    totalExecutions > 0
      ? `${Math.round(
          (successfulExecutions / totalExecutions) * 100
        )}%`
      : "—";

  // 6. Format agent data
  const formattedAgents = agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
    description:
      agent.description || "No description available.",
    status: (
      agent.status === "ACTIVE" ? "Active" : "Inactive"
    ) as "Active" | "Inactive",
    executions: agent.executions,
  }));

  return (
    <div className="flex min-h-screen bg-[#0B1120]">

      <Sidebar />

      <main className="min-w-0 flex-1">

        <Header />

        <div className="p-8">

          {/* Welcome Section */}

          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>
              <h1 className="text-3xl font-bold text-white">
                Overview
              </h1>

              <p className="mt-2 text-gray-400">
                Monitor and manage your AI agents.
              </p>
            </div>

            <Link
              href="/agents/new"
              className="flex w-fit items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <Plus size={18} />
              Create Agent
            </Link>

          </div>

          {/* Dashboard Statistics */}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Total Agents"
              value={String(totalAgents)}
              icon={Bot}
              description="All created agents"
            />

            <StatCard
              title="Active Agents"
              value={String(activeAgents)}
              icon={Activity}
              description="Currently active agents"
            />

            <StatCard
              title="Total Executions"
              value={String(totalExecutions)}
              icon={Play}
              description="Total recorded executions"
            />

            <StatCard
              title="Success Rate"
              value={successRate}
              icon={CheckCircle}
              description="Successful executions"
            />

          </div>

          {/* My Agents */}

          <div className="mt-10">

            <div className="mb-5 flex items-center justify-between">

              <div>
                <h2 className="text-xl font-bold text-white">
                  My Agents
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  Manage your intelligent AI agents.
                </p>
              </div>

              <Link
                href="/agents/new"
                className="flex items-center gap-2 text-sm text-violet-400 transition hover:text-violet-300"
              >
                Create new
                <ArrowUpRight size={16} />
              </Link>

            </div>

            {formattedAgents.length === 0 ? (

              <div className="rounded-xl border border-white/10 bg-[#111827] p-10 text-center">

                <Bot
                  size={40}
                  className="mx-auto mb-4 text-gray-500"
                />

                <h3 className="text-lg font-semibold text-white">
                  No agents created yet
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Create your first AI agent to get started.
                </p>

                <Link
                  href="/agents/new"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >
                  <Plus size={18} />
                  Create Agent
                </Link>

              </div>

            ) : (

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

                {formattedAgents.map((agent) => (
                  <AgentCard
                    key={agent.id}
                    id={agent.id}
                    name={agent.name}
                    description={agent.description}
                    status={agent.status}
                    executions={agent.executions}
                  />
                ))}

              </div>

            )}

          </div>

          {/* Recent Activity */}

          <div className="mt-10 rounded-xl border border-white/10 bg-[#111827] p-6">

            <div className="mb-6 flex items-center justify-between">

              <div>
                <h2 className="text-xl font-bold text-white">
                  Recent Activity
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  Latest tasks executed by your AI agents.
                </p>
              </div>

              <Activity
                size={22}
                className="text-violet-400"
              />

            </div>

            {recentExecutions.length === 0 ? (

              <div className="py-10 text-center">

                <Activity
                  size={35}
                  className="mx-auto mb-3 text-gray-500"
                />

                <h3 className="font-medium text-white">
                  No execution activity yet
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Execute an agent to see its activity here.
                </p>

              </div>

            ) : (

              <div className="space-y-3">

                {recentExecutions.map((execution) => (

                  <Link
                    key={execution.id}
                    href={`/agents/${execution.agentId}`}
                    className="group flex flex-col gap-3 rounded-lg border border-white/5 bg-[#0B1120] p-4 transition hover:border-violet-500/40 sm:flex-row sm:items-center sm:justify-between"
                  >

                    <div className="flex min-w-0 items-start gap-3">

                      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                        <Bot size={20} />
                      </div>

                      <div className="min-w-0">

                        <h3 className="font-semibold text-white">
                          {execution.agent.name}
                        </h3>

                        <p className="mt-1 truncate text-sm text-gray-400">
                          {execution.task}
                        </p>

                        <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                          <Clock size={13} />

                          {execution.createdAt.toLocaleString(
                            "en-IN",
                            {
                              dateStyle: "medium",
                              timeStyle: "short",
                            }
                          )}
                        </div>

                      </div>

                    </div>

                    <div className="flex items-center gap-3 pl-13 sm:pl-0">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          execution.status === "SUCCESS"
                            ? "bg-green-500/10 text-green-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {execution.status}
                      </span>

                      <ChevronRight
                        size={18}
                        className="text-gray-500 transition group-hover:translate-x-1 group-hover:text-violet-400"
                      />

                    </div>

                  </Link>

                ))}

              </div>

            )}

          </div>

        </div>

      </main>

    </div>
  );
}
