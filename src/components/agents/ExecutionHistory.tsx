
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  ArrowUpRight,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Execution {
  id: string;
  task: string;
  response: string;
  status: string;
  createdAt: string;
}

interface ExecutionHistoryProps {
  agentId: string;
  executions: Execution[];
}

const PAGE_SIZE = 5;

export default function ExecutionHistory({
  agentId,
  executions,
}: ExecutionHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  // Search and filter executions
  const filteredExecutions = useMemo(() => {
    return executions.filter((execution) => {
      const matchesSearch =
        execution.task.toLowerCase().includes(searchTerm.toLowerCase()) ||
        execution.response.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || execution.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [executions, searchTerm, statusFilter]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredExecutions.length / PAGE_SIZE)
  );

  const paginatedExecutions = filteredExecutions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
    setExpandedId(null);
  };

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
    setExpandedId(null);
  };

  return (
    <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">

      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
            <Activity size={23} />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">
              Execution History
            </h2>
            <p className="text-sm text-slate-400">
              Previous tasks performed by this agent
            </p>
          </div>
        </div>

        <span className="w-fit rounded-full bg-indigo-500/10 px-3 py-1 text-sm font-medium text-indigo-400">
          {filteredExecutions.length} of {executions.length} Records
        </span>
      </div>

      {/* Search and Filter */}
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_180px]">

        {/* Search */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search tasks or AI responses..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500"
          />
        </div>

        {/* Status Filter */}
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => handleStatusFilter(e.target.value)}
            className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Status</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
          </select>

          <Activity
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
        </div>
      </div>

      {/* Execution Records */}
      {paginatedExecutions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 py-12 text-center">
          <Search size={32} className="mx-auto mb-3 text-slate-500" />

          <h3 className="font-medium text-white">
            No Executions Found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Try another search term or change the status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedExecutions.map((execution, index) => {
            const isExpanded = expandedId === execution.id;
            const isSuccess = execution.status === "SUCCESS";

            const executionNumber =
              (currentPage - 1) * PAGE_SIZE + index + 1;

            return (
              <div
                key={execution.id}
                className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950"
              >
                {/* Execution Header */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : execution.id)
                  }
                  className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-slate-900"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-indigo-400">
                        Execution #{executionNumber}
                      </span>

                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          isSuccess
                            ? "bg-green-500/10 text-green-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {execution.status}
                      </span>
                    </div>

                    <p className="truncate text-sm font-medium text-white">
                      {execution.task}
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      <Clock size={13} />

                      {new Date(execution.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp
                      size={20}
                      className="shrink-0 text-slate-400"
                    />
                  ) : (
                    <ChevronDown
                      size={20}
                      className="shrink-0 text-slate-400"
                    />
                  )}
                </button>

                {/* Expanded Execution */}
                {isExpanded && (
                  <div className="space-y-5 border-t border-slate-800 p-5">

                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-indigo-400">
                        User Task
                      </h3>

                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">
                        {execution.task}
                      </p>
                    </div>

                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-indigo-400">
                        AI Response
                      </h3>

                      <div className="prose prose-invert prose-sm max-w-none prose-headings:text-white prose-p:text-slate-300 prose-strong:text-white prose-li:text-slate-300">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {execution.response}
                        </ReactMarkdown>
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-4">
                      <Link
                        href={`/agents/${agentId}/executions/${execution.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                      >
                        View Full Execution
                        <ArrowUpRight size={16} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {filteredExecutions.length > PAGE_SIZE && (
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-5 sm:flex-row">

          <p className="text-sm text-slate-400">
            Page {currentPage} of {totalPages}
          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => {
                setCurrentPage((page) => Math.max(1, page - 1));
                setExpandedId(null);
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => {
                setCurrentPage((page) => Math.min(totalPages, page + 1));
                setExpandedId(null);
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>

          </div>
        </div>
      )}
    </section>
  );
}
