
import Link from "next/link";

import {
  Bot,
  ArrowUpRight,
  Activity,
} from "lucide-react";

interface AgentCardProps {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Inactive";
  executions: number;
}

export default function AgentCard({
  id,
  name,
  description,
  status,
  executions,
}: AgentCardProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#111827] p-5 text-white transition hover:border-violet-500/40">

      {/* Top Section */}
      <div className="flex items-start justify-between">

        <div className="rounded-lg bg-violet-600/20 p-3">
          <Bot
            size={24}
            className="text-violet-400"
          />
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs ${
            status === "Active"
              ? "bg-green-500/10 text-green-400"
              : "bg-gray-500/10 text-gray-400"
          }`}
        >
          {status}
        </span>

      </div>

      {/* Agent Information */}
      <h3 className="mt-5 text-lg font-semibold">
        {name}
      </h3>

      <p className="mt-2 min-h-10 text-sm text-gray-400">
        {description}
      </p>

      {/* Execution Information */}
      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">

        <span className="flex items-center gap-2 text-xs text-gray-400">
          <Activity size={15} className="text-violet-400" />
          {executions} executions
        </span>

        {/* View Details */}
        <Link
          href={`/agents/${id}`}
          className="flex items-center gap-1 text-sm font-medium text-violet-400 transition hover:text-violet-300"
        >
          View Details
          <ArrowUpRight size={16} />
        </Link>

      </div>

    </div>
  );
}
