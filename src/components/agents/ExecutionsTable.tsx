
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  Search,
  Activity,
  Clock,
  Bot,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Execution {
  id: string;
  agentId: string;
  agentName: string;
  task: string;
  response: string;
  status: string;
  createdAt: string;
}

interface ExecutionsTableProps {
  executions: Execution[];
}

const PAGE_SIZE = 5;

export default function ExecutionsTable({
  executions,
}: ExecutionsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  // Search and filter executions
  const filteredExecutions = useMemo(() => {
    return executions.filter((execution) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        execution.task.toLowerCase().includes(search) ||
        execution.agentName.toLowerCase().includes(search) ||
        execution.response.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "ALL" ||
        execution.status === statusFilter;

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
  };

  const handleFilter = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">

      {/* Summary */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Execution Records
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            All tasks performed by your AI agents.
          </p>
        </div>

        <span className="w-fit rounded-full bg-violet-500/10 px-3 py-1.5 text-sm font-medium text-violet-400">
          {filteredExecutions.length} of {executions.length} Records
        </span>
      </div>

      {/* Search and Filter */}
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_180px]">

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search agent, task or response..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => handleFilter(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
        >
          <option value="ALL">All Status</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>

      </div>

      {/* Execution List */}
      {paginatedExecutions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-700 py-14 text-center">
          <Activity
            size={34}
            className="mx-auto mb-3 text-slate-500"
          />

          <h3 className="font-medium text-white">
            No Executions Found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your search or status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedExecutions.map((execution, index) => {
            const isSuccess = execution.status === "SUCCESS";

            const executionNumber =
              (currentPage - 1) * PAGE_SIZE + index + 1;

            return (
              <div
                key={execution.id}
                className="rounded-lg border border-slate-800 bg-slate-950 p-5 transition hover:border-slate-700"
              >

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

                  <div className="min-w-0 flex-1">

                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-violet-400">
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

                    {/* Agent Name */}
                    <div className="mb-3 flex items-center gap-2 text-sm text-slate-400">
                      <Bot size={16} className="text-violet-400" />

                      <span>
                        {execution.agentName}
                      </span>
                    </div>

                    {/* User Task */}
                    <p className="font-medium leading-6 text-white">
                      {execution.task}
                    </p>

                    {/* Date */}
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                      <Clock size={14} />

                      {new Date(execution.createdAt).toLocaleString(
                        "en-IN",
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }
                      )}
                    </div>

                  </div>

                  {/* View Details */}
                  <Link
                    href={`/agents/${execution.agentId}/executions/${execution.id}`}
                    className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
                  >
                    View Details
                    <ArrowUpRight size={16} />
                  </Link>

                </div>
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
              onClick={() =>
                setCurrentPage((page) => Math.max(1, page - 1))
              }
              className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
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
