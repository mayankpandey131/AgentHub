
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  CalendarClock,
  Plus,
  Bot,
  Clock,
  Pause,
  Play,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

type Agent = {
  id: string;
  name: string;
  provider: string;
  model: string;
};

type Schedule = {
  id: string;
  agentId: string;
  task: string;
  frequency: string;
  cronExpression: string;
  timezone: string;
  isActive: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  createdAt: string;
  agent: {
    id: string;
    name: string;
    provider: string;
    model: string;
  };
};

type Props = {
  agents: Agent[];
};

export default function AgentScheduleManager({ agents }: Props) {
  const router = useRouter();

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [agentId, setAgentId] = useState(agents[0]?.id || "");
  const [task, setTask] = useState("");
  const [frequency, setFrequency] = useState<"DAILY" | "WEEKLY">("DAILY");
  const [time, setTime] = useState("09:00");
  const [dayOfWeek, setDayOfWeek] = useState("1");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch schedules from API
  const loadSchedules = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/schedules", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load schedules.");
      }

      setSchedules(data.schedules || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch without synchronously setting state inside the effect
  useEffect(() => {
    let cancelled = false;

    async function fetchInitialSchedules() {
      try {
        const response = await fetch("/api/schedules", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load schedules.");
        }

        if (!cancelled) {
          setSchedules(data.schedules || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load schedules."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchInitialSchedules();

    return () => {
      cancelled = true;
    };
  }, []);

  // Create schedule
  const handleCreate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!agentId) {
      setError("Please select an agent.");
      return;
    }

    if (task.trim().length < 3) {
      setError("Task must contain at least 3 characters.");
      return;
    }

    try {
      setCreating(true);

      const response = await fetch("/api/schedules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          agentId,
          task: task.trim(),
          frequency,
          time,
          ...(frequency === "WEEKLY" && {
            dayOfWeek: Number(dayOfWeek),
          }),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create schedule.");
      }

      setSuccess("Your agent schedule has been created successfully.");
      setTask("");

      await loadSchedules();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setCreating(false);
    }
  };

  // Pause, resume or delete schedule
  const handleScheduleAction = async (
    id: string,
    action: "PAUSE" | "RESUME" | "DELETE"
  ) => {
    setError("");
    setSuccess("");

    const confirmed =
      action !== "DELETE" ||
      window.confirm("Are you sure you want to delete this schedule?");

    if (!confirmed) return;

    try {
      setActionId(id);

      const response = await fetch(`/api/schedules/${id}`, {
        method: action === "DELETE" ? "DELETE" : "PATCH",
        ...(action !== "DELETE" && {
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action }),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Schedule action failed.");
      }

      setSuccess(data.message || "Schedule updated successfully.");

      await loadSchedules();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setActionId("");
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) return "Not yet";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    });
  };

  const weeklyDays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <CalendarClock size={28} />
          </div>

          <div>
            <h1 className="text-3xl font-bold">Scheduled Agents</h1>
            <p className="mt-2 text-sm text-gray-400">
              Automate your AI agents with recurring schedules.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSchedules()}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Schedules"
          value={schedules.length}
          icon={<CalendarClock size={21} />}
        />

        <StatCard
          label="Active Schedules"
          value={schedules.filter((item) => item.isActive).length}
          icon={<Play size={21} />}
        />

        <StatCard
          label="Paused Schedules"
          value={schedules.filter((item) => !item.isActive).length}
          icon={<Pause size={21} />}
        />
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Create Schedule */}
      <section className="mb-8 rounded-xl border border-white/10 bg-[#111827] p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-violet-500/10 p-2.5 text-violet-400">
            <Plus size={22} />
          </div>

          <div>
            <h2 className="text-lg font-semibold">Create New Schedule</h2>
            <p className="text-sm text-gray-400">
              Configure when your AI agent should run automatically.
            </p>
          </div>
        </div>

        {agents.length === 0 ? (
          <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-300">
            No active agents found. Activate or create an agent before
            scheduling it.
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Select Agent
              </label>

              <select
                value={agentId}
                onChange={(event) => setAgentId(event.target.value)}
                required
                className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
              >
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name} — {agent.provider}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Task Instructions
              </label>

              <textarea
                value={task}
                onChange={(event) => setTask(event.target.value)}
                placeholder="Example: Summarize my latest project updates and prepare a daily report."
                rows={4}
                minLength={3}
                maxLength={2000}
                required
                className="w-full resize-y rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500"
              />

              <p className="mt-1 text-right text-xs text-gray-500">
                {task.length}/2000 characters
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Frequency
                </label>

                <select
                  value={frequency}
                  onChange={(event) =>
                    setFrequency(event.target.value as "DAILY" | "WEEKLY")
                  }
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                >
                  <option value="DAILY">Every day</option>
                  <option value="WEEKLY">Every week</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Execution Time (IST)
                </label>

                <input
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  required
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {frequency === "WEEKLY" && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Select Day
                </label>

                <select
                  value={dayOfWeek}
                  onChange={(event) => setDayOfWeek(event.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                >
                  {weeklyDays.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock size={15} />
              All schedules use Asia/Kolkata timezone.
            </div>

            <button
              type="submit"
              disabled={creating || !agentId}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {creating ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating Schedule...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Create Schedule
                </>
              )}
            </button>
          </form>
        )}
      </section>

      {/* Schedule List */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Your Schedules</h2>
            <p className="mt-1 text-sm text-gray-400">
              Manage your recurring AI agent tasks.
            </p>
          </div>

          <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-400">
            {schedules.length} schedules
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#111827] py-16 text-gray-400">
            <Loader2 size={22} className="mr-3 animate-spin" />
            Loading schedules...
          </div>
        ) : schedules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-[#111827] px-6 py-16 text-center">
            <CalendarClock size={38} className="mx-auto mb-4 text-gray-500" />

            <h3 className="font-semibold">No schedules yet</h3>

            <p className="mt-2 text-sm text-gray-400">
              Create your first recurring AI agent schedule above.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="rounded-xl border border-white/10 bg-[#111827] p-5"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                        <Bot size={21} />
                      </div>

                      <div>
                        <h3 className="font-semibold">
                          {schedule.agent.name}
                        </h3>

                        <p className="text-xs text-gray-500">
                          {schedule.agent.provider} · {schedule.agent.model}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          schedule.isActive
                            ? "bg-green-500/10 text-green-400"
                            : "bg-yellow-500/10 text-yellow-400"
                        }`}
                      >
                        {schedule.isActive ? "Active" : "Paused"}
                      </span>
                    </div>

                    <p className="mb-4 whitespace-pre-wrap break-words text-sm leading-6 text-gray-300">
                      {schedule.task}
                    </p>

                    <div className="grid gap-3 text-xs text-gray-400 sm:grid-cols-2">
                      <p>
                        <span className="text-gray-500">Frequency: </span>
                        {schedule.frequency}
                      </p>

                      <p>
                        <span className="text-gray-500">Schedule: </span>
                        {schedule.cronExpression}
                      </p>

                      <p>
                        <span className="text-gray-500">Last run: </span>
                        {formatDate(schedule.lastRunAt)}
                      </p>

                      <p>
                        <span className="text-gray-500">Last status: </span>
                        {schedule.lastStatus || "Not executed"}
                      </p>
                    </div>

                    {schedule.lastError && (
                      <p className="mt-3 break-words text-xs text-red-400">
                        Last error: {schedule.lastError}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={actionId === schedule.id}
                      onClick={() =>
                        void handleScheduleAction(
                          schedule.id,
                          schedule.isActive ? "PAUSE" : "RESUME"
                        )
                      }
                      className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
                    >
                      {actionId === schedule.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : schedule.isActive ? (
                        <Pause size={15} />
                      ) : (
                        <Play size={15} />
                      )}

                      {schedule.isActive ? "Pause" : "Resume"}
                    </button>

                    <button
                      type="button"
                      disabled={actionId === schedule.id}
                      onClick={() =>
                        void handleScheduleAction(schedule.id, "DELETE")
                      }
                      className="flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111827] p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-gray-400">{label}</p>
        <span className="text-violet-400">{icon}</span>
      </div>

      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}
