
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import Sidebar from "@/components/dashboard/Sidebar";

import {
  Activity,
  Bot,
  CheckCircle,
  XCircle,
  TrendingUp,
  CalendarDays,
} from "lucide-react";

export default async function AnalyticsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 1. Fetch all agents belonging to the logged-in user
  const agents = await prisma.agent.findMany({
    where: {
      clerkUserId: userId,
    },
    orderBy: {
      executions: "desc",
    },
  });

  // 2. Get all executions belonging to the user's agents
  const executions = await prisma.agentExecution.findMany({
    where: {
      agent: {
        clerkUserId: userId,
      },
    },
    select: {
      status: true,
      createdAt: true,
      agentId: true,
    },
  });

  // 3. Calculate statistics
  const totalAgents = agents.length;

  const activeAgents = agents.filter(
    (agent) => agent.status === "ACTIVE"
  ).length;

  const totalExecutions = executions.length;

  const successfulExecutions = executions.filter(
    (execution) => execution.status === "SUCCESS"
  ).length;

  const failedExecutions = executions.filter(
    (execution) => execution.status === "FAILED"
  ).length;

  const successRate =
    totalExecutions > 0
      ? Math.round(
          (successfulExecutions / totalExecutions) * 100
        )
      : 0;

  // 4. Wait for the incoming request before accessing current time
  await connection();

  // 5. Prepare last 7 days activity
  const today = new Date();

  const dailyActivity = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date(today);

      date.setHours(0, 0, 0, 0);
      date.setDate(today.getDate() - (6 - index));

      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);

      const count = executions.filter((execution) => {
        const executionDate = new Date(execution.createdAt);

        return (
          executionDate >= date &&
          executionDate < nextDate
        );
      }).length;

      return {
        label: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        count,
      };
    }
  );

  const maxDailyCount = Math.max(
    ...dailyActivity.map((day) => day.count),
    1
  );

  // 6. Prepare agent-wise statistics
  const agentStats = agents.map((agent) => {
    const agentExecutions = executions.filter(
      (execution) => execution.agentId === agent.id
    );

    const successful = agentExecutions.filter(
      (execution) => execution.status === "SUCCESS"
    ).length;

    return {
      id: agent.id,
      name: agent.name,
      status: agent.status,
      total: agentExecutions.length,
      successful,
      failed: agentExecutions.length - successful,
    };
  });

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-white">
      <Sidebar />

      <main className="min-w-0 flex-1 px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Analytics
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Track performance and monitor your AI agents.
          </p>
        </div>

        {/* Overview Cards */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Agents"
            value={totalAgents}
            subtitle="All created agents"
            icon={<Bot size={23} />}
          />

          <StatCard
            title="Active Agents"
            value={activeAgents}
            subtitle="Currently active agents"
            icon={<Activity size={23} />}
          />

          <StatCard
            title="Total Executions"
            value={totalExecutions}
            subtitle="Total recorded executions"
            icon={<TrendingUp size={23} />}
          />

          <StatCard
            title="Success Rate"
            value={`${successRate}%`}
            subtitle="Successful executions"
            icon={<CheckCircle size={23} />}
          />
        </div>

        {/* Success and Failure */}
        <div className="mb-8 grid gap-5 lg:grid-cols-2">
          {/* Execution Overview */}
          <section className="rounded-xl border border-white/10 bg-[#111827] p-6">
            <h2 className="mb-6 text-lg font-semibold">
              Execution Overview
            </h2>

            {/* Successful Executions */}
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-green-500/10 p-3 text-green-400">
                  <CheckCircle size={22} />
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    Successful Executions
                  </p>

                  <p className="text-2xl font-bold">
                    {successfulExecutions}
                  </p>
                </div>
              </div>
            </div>

            {/* Success Progress Bar */}
            <div className="h-3 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-green-500 transition-all"
                style={{
                  width: `${successRate}%`,
                }}
              />
            </div>

            {/* Failed Executions */}
            <div className="mt-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-red-500/10 p-3 text-red-400">
                  <XCircle size={22} />
                </div>

                <div>
                  <p className="text-sm text-gray-400">
                    Failed Executions
                  </p>

                  <p className="text-2xl font-bold">
                    {failedExecutions}
                  </p>
                </div>
              </div>

              <span className="text-sm text-red-400">
                {totalExecutions > 0
                  ? `${Math.round(
                      (failedExecutions / totalExecutions) * 100
                    )}%`
                  : "0%"}
              </span>
            </div>
          </section>

          {/* Last 7 Days Activity */}
          <section className="rounded-xl border border-white/10 bg-[#111827] p-6">
            <div className="mb-6 flex items-center gap-3">
              <CalendarDays
                className="text-violet-400"
                size={22}
              />

              <h2 className="text-lg font-semibold">
                Last 7 Days Activity
              </h2>
            </div>

            <div className="flex h-48 items-end justify-between gap-3 border-b border-slate-700 pb-2">
              {dailyActivity.map((day, index) => {
                const height =
                  day.count > 0
                    ? Math.max(
                        (day.count / maxDailyCount) * 100,
                        8
                      )
                    : 0;

                return (
                  <div
                    key={`${day.label}-${index}`}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-xs text-gray-400">
                      {day.count}
                    </span>

                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="w-full max-w-10 rounded-t-md bg-violet-500 transition-all"
                        style={{
                          height: `${height}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-gray-400">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Agent-wise Statistics */}
        <section className="rounded-xl border border-white/10 bg-[#111827] p-6">
          <div className="mb-6">
            <h2 className="text-xl font-semibold">
              Agent Performance
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Execution statistics for each AI agent.
            </p>
          </div>

          {agentStats.length === 0 ? (
            <div className="py-10 text-center text-gray-400">
              No agents available yet.
            </div>
          ) : (
            <div className="space-y-4">
              {agentStats.map((agent) => {
                const rate =
                  agent.total > 0
                    ? Math.round(
                        (agent.successful / agent.total) * 100
                      )
                    : 0;

                return (
                  <div
                    key={agent.id}
                    className="rounded-lg border border-white/10 bg-[#0B1120] p-5"
                  >
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-semibold">
                          {agent.name}
                        </h3>

                        <span
                          className={`mt-2 inline-block rounded-full px-3 py-1 text-xs ${
                            agent.status === "ACTIVE"
                              ? "bg-green-500/10 text-green-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {agent.status}
                        </span>
                      </div>

                      <div className="flex gap-5 text-sm">
                        <div>
                          <p className="text-gray-400">
                            Total
                          </p>

                          <p className="font-semibold">
                            {agent.total}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-400">
                            Success
                          </p>

                          <p className="font-semibold text-green-400">
                            {agent.successful}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-400">
                            Failed
                          </p>

                          <p className="font-semibold text-red-400">
                            {agent.failed}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Agent Success Progress */}
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-violet-500"
                        style={{
                          width: `${rate}%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-right text-xs text-gray-400">
                      {rate}% success rate
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Reusable Statistics Card
function StatCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111827] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-400">
          {title}
        </p>

        <div className="text-violet-400">
          {icon}
        </div>
      </div>

      <h3 className="text-3xl font-bold">
        {value}
      </h3>

      <p className="mt-2 text-xs text-gray-500">
        {subtitle}
      </p>
    </div>
  );
}
