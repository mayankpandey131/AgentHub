 "use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Mail, Search, RefreshCw, Inbox, MailOpen, X, Loader2,
  AlertCircle, Calendar, User, Plus, Send, CheckCircle2,
} from "lucide-react";

type Email = {
  id: string | null;
  threadId: string | null;
  from: string;
  to: string;
  cc: string;
  subject: string;
  date: string;
  snippet: string;
  bodyText: string;
  bodyHtml: string;
  isUnread: boolean;
};

type EmailResponse = {
  success: boolean;
  account?: string;
  total?: number;
  emails?: Email[];
  message?: string;
};

export default function GmailInbox() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [account, setAccount] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendNotice, setSendNotice] = useState("");
  const [sendError, setSendError] = useState("");

  const fetchEmails = useCallback(async (query = "", isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ limit: "20" });
      if (query.trim()) params.set("q", query.trim());

      const response = await fetch(
        `/api/integrations/google/emails?${params.toString()}`,
        { method: "GET", cache: "no-store" }
      );
      const data: EmailResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load Gmail emails.");
      }

      setEmails(data.emails || []);
      setAccount(data.account || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong while loading emails."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialEmails() {
      try {
        const response = await fetch("/api/integrations/google/emails?limit=20", {
          method: "GET",
          cache: "no-store",
        });
        const data: EmailResponse = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load Gmail emails.");
        }

        if (!cancelled) {
          setEmails(data.emails || []);
          setAccount(data.account || "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load Gmail emails."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInitialEmails();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    setActiveSearch(query);
    setSelectedEmail(null);
    fetchEmails(query);
  }

  function clearSearch() {
    setSearch("");
    setActiveSearch("");
    setSelectedEmail(null);
    fetchEmails("");
  }

  function handleRefresh() {
    fetchEmails(activeSearch, true);
  }

  async function handleSendEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendNotice("");
    setSendError("");

    if (!recipient.trim() || !subject.trim() || !message.trim()) {
      setSendError("Please fill in recipient, subject and message.");
      return;
    }

    setSending(true);
    try {
      const response = await fetch("/api/integrations/google/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipient.trim(),
          cc: cc.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data: { success: boolean; message?: string } = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send email.");
      }

      setSendNotice("Email sent successfully!");
      setRecipient("");
      setCc("");
      setSubject("");
      setMessage("");
      setComposeOpen(false);
      await fetchEmails(activeSearch, true);
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Something went wrong while sending."
      );
    } finally {
      setSending(false);
    }
  }

  function formatDate(date: string) {
    if (!date) return "";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return date;
    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function getSenderName(from: string) {
    const match = from.match(/^(.*?)\s*<.*>$/);
    return match?.[1]?.replaceAll('"', "").trim() || from;
  }

  const filteredEmails = useMemo(
    () => (unreadOnly ? emails.filter((email) => email.isUnread) : emails),
    [emails, unreadOnly]
  );

  const unreadCount = emails.filter((email) => email.isUnread).length;

  return (
    <div className="space-y-5">
      {sendNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
          <CheckCircle2 size={17} /> {sendNotice}
          <button className="ml-auto" onClick={() => setSendNotice("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Compose email */}
      {composeOpen && (
        <section className="rounded-xl border border-violet-500/30 bg-[#111827] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                <Send size={20} />
              </div>
              <div>
                <h2 className="font-semibold">Compose Email</h2>
                <p className="text-xs text-gray-400">Send an email using your connected Gmail account.</p>
              </div>
            </div>
            <button
              onClick={() => {
                setComposeOpen(false);
                setSendError("");
              }}
              className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              aria-label="Close compose"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSendEmail} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-gray-400">To *</label>
              <input
                type="text"
                required
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                placeholder="recipient@example.com"
                className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-gray-400">CC (optional)</label>
              <input
                type="text"
                value={cc}
                onChange={(event) => setCc(event.target.value)}
                placeholder="cc@example.com"
                className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-gray-400">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Email subject"
                className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-gray-400">Message *</label>
              <textarea
                required
                rows={8}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Write your email here..."
                className="w-full resize-y rounded-lg border border-white/10 bg-[#0B1120] px-3 py-3 text-sm leading-6 text-white outline-none focus:border-violet-500"
              />
            </div>

            {sendError && (
              <p className="flex items-center gap-2 text-sm text-red-400">
                <AlertCircle size={16} /> {sendError}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                disabled={sending}
                className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                {sending ? "Sending..." : "Send Email"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Inbox Section */}
        <section className="min-w-0 rounded-xl border border-white/10 bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                <Inbox size={23} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Inbox</h2>
                <p className="text-xs text-gray-400">{account || "Your connected Gmail account"}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setComposeOpen(true);
                  setSendNotice("");
                  setSendError("");
                }}
                className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium hover:bg-violet-500"
              >
                <Plus size={16} /> Compose
              </button>
              <button
                onClick={handleRefresh}
                disabled={loading || refreshing}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
              >
                {refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                Refresh
              </button>
            </div>
          </div>

          <div className="border-b border-white/10 p-5">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/10 bg-[#0B1120] px-3">
                <Search size={17} className="shrink-0 text-gray-500" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search emails..."
                  className="w-full min-w-0 bg-transparent py-3 text-sm text-white outline-none placeholder:text-gray-500"
                />
                {search && (
                  <button type="button" onClick={clearSearch} className="text-gray-400 hover:text-white" aria-label="Clear search">
                    <X size={16} />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={loading || refreshing}
                className="rounded-lg bg-violet-600 px-4 text-sm font-medium transition hover:bg-violet-500 disabled:opacity-50"
              >
                Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-gray-400">{emails.length} emails loaded</p>
              <button
                onClick={() => setUnreadOnly((previous) => !previous)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  unreadOnly ? "bg-violet-500/20 text-violet-300" : "bg-white/5 text-gray-400 hover:text-white"
                }`}
              >
                {unreadOnly ? "Showing unread" : "Show unread"} ({unreadCount})
              </button>
            </div>
          </div>

          <div className="max-h-162.5 overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-20">
                <Loader2 size={28} className="animate-spin text-violet-400" />
                <p className="text-sm text-gray-400">Loading your emails...</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center gap-3 p-10 text-center">
                <AlertCircle size={30} className="text-red-400" />
                <p className="text-sm text-red-400">{error}</p>
                <button onClick={() => fetchEmails(activeSearch)} className="rounded-lg bg-violet-600 px-4 py-2 text-sm">
                  Try again
                </button>
              </div>
            ) : filteredEmails.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-20 text-center">
                <MailOpen size={35} className="text-gray-500" />
                <p className="font-medium text-gray-300">No emails found</p>
                <p className="text-xs text-gray-500">Try another search or check your inbox.</p>
              </div>
            ) : (
              filteredEmails.map((email) => (
                <button
                  key={email.id}
                  onClick={() => setSelectedEmail(email)}
                  className={`w-full border-b border-white/5 p-5 text-left transition hover:bg-white/5 ${
                    selectedEmail?.id === email.id ? "bg-violet-500/10" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-sm font-semibold text-violet-300">
                      {getSenderName(email.from).charAt(0).toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`truncate text-sm ${email.isUnread ? "font-bold text-white" : "font-medium text-gray-300"}`}>
                          {getSenderName(email.from)}
                        </p>
                        <span className="shrink-0 text-xs text-gray-500">{formatDate(email.date)}</span>
                      </div>
                      <p className={`mt-1 truncate text-sm ${email.isUnread ? "font-semibold text-gray-200" : "text-gray-400"}`}>
                        {email.subject}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                        {email.snippet || "No preview available."}
                      </p>
                      {email.isUnread && (
                        <span className="mt-2 inline-block rounded-full bg-violet-500/15 px-2 py-1 text-[10px] font-medium text-violet-300">
                          Unread
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Email Details */}
        <section className="min-w-0 rounded-xl border border-white/10 bg-[#111827]">
          {selectedEmail ? (
            <div className="p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Email Details</h2>
                <button
                  onClick={() => setSelectedEmail(null)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
                  aria-label="Close email details"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="mb-6 rounded-lg bg-[#0B1120] p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-300">
                    <User size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold">{getSenderName(selectedEmail.from)}</p>
                    <p className="break-all text-xs text-gray-500">{selectedEmail.from}</p>
                  </div>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="mb-1 text-xs text-gray-500">Subject</p>
                    <p className="break-words font-semibold text-white">{selectedEmail.subject}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-gray-500">To</p>
                    <p className="break-words text-gray-300">{selectedEmail.to || "Not available"}</p>
                  </div>
                  {selectedEmail.cc && (
                    <div>
                      <p className="mb-1 text-xs text-gray-500">CC</p>
                      <p className="break-words text-gray-300">{selectedEmail.cc}</p>
                    </div>
                  )}
                  <div>
                    <p className="mb-1 text-xs text-gray-500">Received</p>
                    <p className="flex items-center gap-2 text-gray-300">
                      <Calendar size={14} /> {formatDate(selectedEmail.date)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Email Content</h3>
                  {selectedEmail.bodyText && (
                    <span className="rounded-full bg-green-500/10 px-2 py-1 text-[10px] text-green-400">
                      Full message
                    </span>
                  )}
                </div>
                <div className="max-h-120 overflow-y-auto rounded-lg border border-white/10 bg-[#0B1120] p-5">
                  {selectedEmail.bodyText ? (
                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                      {selectedEmail.bodyText}
                    </p>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                      {selectedEmail.snippet || "No email content available."}
                    </p>
                  )}
                </div>
                {!selectedEmail.bodyText && (
                  <p className="mt-3 text-xs text-yellow-500">
                    Full message content is unavailable for this email.
                  </p>
                )}
                {selectedEmail.bodyHtml && (
                  <p className="mt-3 text-xs text-gray-500">
                    HTML email content is available. It is not rendered directly for security.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex min-h-100 flex-col items-center justify-center p-8 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400">
                <Mail size={30} />
              </div>
              <h3 className="font-semibold text-white">Select an email</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-gray-500">
                Choose an email from your inbox to view its complete content and details.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
