
"use client";

import { FormEvent, useState } from "react";
import {
  Search,
  ExternalLink,
  Loader2,
  MessageSquare,
  Hash,
  UserRound,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

type SlackSearchMessage = {
  authorUserId: string | null;
  channelId: string | null;
  timestamp: string | null;
  content: string;
  permalink: string | null;
  isBot: boolean;
};

type SlackSearchResponse = {
  success: boolean;
  total?: number;
  messages?: SlackSearchMessage[];
  warning?: string | null;
  message?: string;
};

const CHANNEL_FILTERS = [
  { label: "Public", value: "public_channel" },
  { label: "Private", value: "private_channel" },
  { label: "Direct messages", value: "im" },
  { label: "Group DMs", value: "mpim" },
];

function formatTimestamp(value: string | null) {
  if (!value) return "Time unavailable";

  const milliseconds = Number(value) * 1000;

  if (!Number.isFinite(milliseconds)) {
    return "Time unavailable";
  }

  return new Date(milliseconds).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function SlackMessageSearch({
  initialUserConnected,
}: {
  initialUserConnected: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<string[]>([
    "public_channel",
    "private_channel",
    "im",
    "mpim",
  ]);

  const [messages, setMessages] = useState<SlackSearchMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [warning, setWarning] = useState("");

  function toggleFilter(value: string) {
    setSelectedFilters((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value]
    );
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!query.trim()) {
      setError("Please enter a message or keyword to search.");
      return;
    }

    if (selectedFilters.length === 0) {
      setError("Please select at least one channel type.");
      return;
    }

    setLoading(true);
    setError("");
    setWarning("");
    setMessages([]);
    setTotal(0);
    setSearched(true);

    try {
      const response = await fetch("/api/integrations/slack/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          query: query.trim(),
          channelTypes: selectedFilters,
        }),
      });

      const data: SlackSearchResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Slack search failed.");
      }

      setMessages(data.messages || []);
      setTotal(data.total || 0);
      setWarning(data.warning || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while searching Slack."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-white/10 bg-[#111827] p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          <Search size={24} />
        </div>

        <div>
          <h2 className="text-lg font-semibold">Slack Message Search</h2>
          <p className="text-sm text-gray-400">
            Search messages across your connected Slack workspace.
          </p>
        </div>
      </div>

      {!initialUserConnected ? (
        <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-5">
          <div className="flex items-center gap-2 text-yellow-400">
            <AlertCircle size={19} />
            <p className="font-medium">Slack User Connection Required</p>
          </div>

          <p className="mt-2 text-sm text-gray-400">
            Connect your Slack user account to enable message search.
          </p>

          <a
            href="/api/integrations/slack/user/connect"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Connect Slack User
            <ExternalLink size={15} />
          </a>
        </div>
      ) : (
        <>
          <form onSubmit={handleSearch} className="space-y-5">
            <div>
              <label
                htmlFor="slack-search"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Search keyword or message
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="slack-search"
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g. hello, project update, meeting..."
                  maxLength={500}
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-violet-500"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search size={17} />
                      Search
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-medium text-gray-300">
                Search in
              </p>

              <div className="flex flex-wrap gap-2">
                {CHANNEL_FILTERS.map((filter) => {
                  const active = selectedFilters.includes(filter.value);

                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => toggleFilter(filter.value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        active
                          ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
                          : "border-white/10 bg-[#0B1120] text-gray-400 hover:border-white/20"
                      }`}
                    >
                      {active && (
                        <CheckCircle2
                          size={13}
                          className="mr-1 inline"
                        />
                      )}
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {warning && (
            <div className="mt-5 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-3 text-xs text-yellow-400">
              Slack API warning: {warning}
            </div>
          )}

          {searched && !loading && !error && (
            <div className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">Search Results</h3>
                <span className="text-xs text-gray-400">
                  {total} result(s) found
                </span>
              </div>

              {messages.length === 0 ? (
                <div className="rounded-lg border border-white/5 bg-[#0B1120] p-8 text-center">
                  <MessageSquare
                    size={30}
                    className="mx-auto mb-3 text-gray-500"
                  />
                  <p className="font-medium text-gray-300">
                    No messages found
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    Try another keyword or change your channel filters.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((message, index) => (
                    <div
                      key={`${message.channelId}-${message.timestamp}-${index}`}
                      className="rounded-lg border border-white/5 bg-[#0B1120] p-4 transition hover:border-violet-500/30"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <UserRound size={14} />
                            {message.authorUserId || "Unknown user"}
                          </span>

                          <span className="flex items-center gap-1">
                            <Hash size={14} />
                            {message.channelId || "Unknown channel"}
                          </span>

                          {message.isBot && (
                            <span className="rounded bg-violet-500/10 px-2 py-1 text-violet-300">
                              Bot
                            </span>
                          )}
                        </div>

                        <span className="text-xs text-gray-500">
                          {formatTimestamp(message.timestamp)}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-200">
                        {message.content}
                      </p>

                      {message.permalink && (
                        <a
                          href={message.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-violet-400 transition hover:text-violet-300"
                        >
                          Open in Slack
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
