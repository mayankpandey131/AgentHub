"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Play,
  Loader2,
  Sparkles,
  AlertCircle,
  Mail,
  Send,
  CheckCircle2,
  MessageSquare,
} from "lucide-react";

interface AgentExecutionPanelProps {
  agentId: string;
  agentName: string;
  currentStatus: string;
}

interface EmailDraft {
  to: string;
  cc: string;
  subject: string;
  message: string;
}

interface SlackDraft {
  channel: string;
  message: string;
}

export default function AgentExecutionPanel({
  agentId,
  agentName,
  currentStatus,
}: AgentExecutionPanelProps) {
  const router = useRouter();

  const [task, setTask] = useState("");
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  const [slackDraft, setSlackDraft] = useState<SlackDraft | null>(null);
  const [sendingSlack, setSendingSlack] = useState(false);
  const [slackError, setSlackError] = useState("");
  const [slackSuccess, setSlackSuccess] = useState("");

  const isActive = currentStatus === "ACTIVE";

  const handleExecute = async () => {
    if (!task.trim()) {
      setError("Please enter a task first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResponse("");
      setEmailDraft(null);
      setSlackDraft(null);
      setSlackError("");
      setSlackSuccess("");
      setSendError("");
      setSendSuccess("");

      const result = await fetch(`/api/agents/${agentId}/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          task: task.trim(),
        }),
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(data.message || "Agent execution failed");
      }

      setResponse(data.response || "No response received.");

      if (data.emailDraft) {
        setEmailDraft({
          to: data.emailDraft.to || "",
          cc: data.emailDraft.cc || "",
          subject: data.emailDraft.subject || "",
          message: data.emailDraft.message || "",
        });
      }

      if (data.slackDraft) {
        setSlackDraft({
          channel: data.slackDraft.channel || "",
          message: data.slackDraft.message || "",
        });
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (field: keyof EmailDraft, value: string) => {
    setEmailDraft((current) =>
      current ? { ...current, [field]: value } : current
    );
    setSendError("");
    setSendSuccess("");
  };


  const updateSlackDraft = (field: keyof SlackDraft, value: string) => {
    setSlackDraft((current) =>
      current ? { ...current, [field]: value } : current
    );
    setSlackError("");
    setSlackSuccess("");
  };

  const handleSendSlackMessage = async () => {
    if (!slackDraft) return;

    if (!slackDraft.channel.trim() || !slackDraft.message.trim()) {
      setSlackError("Please provide both a channel and a message.");
      return;
    }

    const confirmed = window.confirm(
      `Send this message to #${slackDraft.channel.replace(/^#/, "")}?`
    );

    if (!confirmed) return;

    try {
      setSendingSlack(true);
      setSlackError("");
      setSlackSuccess("");

      const result = await fetch("/api/integrations/slack/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: slackDraft.channel.trim(),
          message: slackDraft.message.trim(),
        }),
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(data.message || "Unable to send Slack message.");
      }

      setSlackSuccess(
        data.message || `Message sent successfully to #${slackDraft.channel}.`
      );
    } catch (err) {
      setSlackError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSendingSlack(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailDraft) return;

    if (!emailDraft.to.trim()) {
      setSendError("Please enter the recipient email address.");
      return;
    }

    if (!emailDraft.subject.trim()) {
      setSendError("Please enter an email subject.");
      return;
    }

    if (!emailDraft.message.trim()) {
      setSendError("Please enter the email message.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to send this email to ${emailDraft.to.trim()}?`
    );

    if (!confirmed) return;

    try {
      setSendingEmail(true);
      setSendError("");
      setSendSuccess("");

      const result = await fetch("/api/integrations/google/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: emailDraft.to.trim(),
          cc: emailDraft.cc.trim(),
          subject: emailDraft.subject.trim(),
          message: emailDraft.message.trim(),
        }),
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(data.message || "Unable to send email.");
      }

      setSendSuccess(
        data.message || "Email sent successfully through Gmail."
      );
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          <Bot size={24} />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">
            Execute Agent
          </h2>

          <p className="text-sm text-slate-400">
            Give {agentName} a task to perform.
          </p>
        </div>
      </div>

      {/* Task Input */}
      <label
        htmlFor="agent-task"
        className="mb-2 block text-sm font-medium text-slate-300"
      >
        Enter Your Task
      </label>

      <textarea
        id="agent-task"
        value={task}
        onChange={(e) => setTask(e.target.value)}
        placeholder="Enter your task here..."
        rows={5}
        maxLength={10000}
        disabled={loading}
        className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-indigo-500 disabled:opacity-60"
      />

      <div className="mt-2 flex justify-between text-xs text-slate-500">
        <span>Describe what you want your agent to do.</span>
        <span>{task.length}/10000</span>
      </div>

      {/* Execution Error */}
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Execute Button */}
      <button
        onClick={handleExecute}
        disabled={loading || !isActive || !task.trim()}
        className="mt-5 flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Executing Agent...
          </>
        ) : (
          <>
            <Play size={18} />
            Execute Agent
          </>
        )}
      </button>

      {!isActive && (
        <p className="mt-3 text-sm text-amber-400">
          This agent is inactive. Activate it before execution.
        </p>
      )}

      {/* AI Response */}
      {response && (
        <div className="mt-8 rounded-xl border border-indigo-500/30 bg-slate-950 p-5">
          <div className="mb-5 flex items-center gap-2 text-indigo-400">
            <Sparkles size={20} />
            <h3 className="font-semibold">AI Response</h3>
          </div>

          <div
            className="prose prose-invert prose-sm max-w-none
              prose-headings:text-white
              prose-p:text-slate-300
              prose-strong:text-white
              prose-li:text-slate-300
              prose-a:text-indigo-400
              prose-th:text-white
              prose-td:text-slate-300
              prose-pre:bg-slate-900
              prose-code:text-indigo-300
              prose-table:block prose-table:overflow-x-auto"
          >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {response.replace(/<br\s*\/?>/gi, "\n")}
            </ReactMarkdown>
          </div>
        </div>
      )}

      {/* Editable AI Email Draft */}
      {emailDraft && (
        <div className="mt-8 rounded-xl border border-emerald-500/30 bg-slate-950 p-5">
          <div className="mb-2 flex items-center gap-2 text-emerald-400">
            <Mail size={20} />
            <h3 className="font-semibold">AI Email Draft</h3>
          </div>

          <p className="mb-5 text-sm text-slate-400">
            Review and edit the AI-generated email. Nothing will be sent until
            you confirm below.
          </p>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="draft-to"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                To
              </label>
              <input
                id="draft-to"
                type="email"
                value={emailDraft.to}
                onChange={(e) => updateDraft("to", e.target.value)}
                placeholder="recipient@example.com"
                disabled={sendingEmail}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="draft-cc"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                CC <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="draft-cc"
                type="text"
                value={emailDraft.cc}
                onChange={(e) => updateDraft("cc", e.target.value)}
                placeholder="cc@example.com"
                disabled={sendingEmail}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="draft-subject"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Subject
              </label>
              <input
                id="draft-subject"
                type="text"
                value={emailDraft.subject}
                onChange={(e) => updateDraft("subject", e.target.value)}
                placeholder="Email subject"
                disabled={sendingEmail}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="draft-message"
                className="mb-2 block text-sm font-medium text-slate-300"
              >
                Message
              </label>
              <textarea
                id="draft-message"
                value={emailDraft.message}
                onChange={(e) => updateDraft("message", e.target.value)}
                rows={9}
                placeholder="Write your email..."
                disabled={sendingEmail}
                className="w-full resize-y rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-emerald-500 disabled:opacity-60"
              />
            </div>
          </div>

          {sendError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              <AlertCircle size={18} className="shrink-0" />
              {sendError}
            </div>
          )}

          {sendSuccess && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
              <CheckCircle2 size={18} className="shrink-0" />
              {sendSuccess}
            </div>
          )}

          <button
            onClick={handleSendEmail}
            disabled={sendingEmail || !emailDraft.to.trim()}
            className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sendingEmail ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Sending Email...
              </>
            ) : (
              <>
                <Send size={18} />
                Confirm & Send Email
              </>
            )}
          </button>

          <p className="mt-3 text-xs text-slate-500">
            Clicking the button asks for one more confirmation before Gmail
            sends the email.
          </p>
        </div>
      )}

      {/* Editable AI Slack Message Draft */}
      {slackDraft && (
        <div className="mt-8 rounded-xl border border-sky-500/30 bg-slate-950 p-5">
          <div className="mb-2 flex items-center gap-2 text-sky-400">
            <MessageSquare size={20} />
            <h3 className="font-semibold">AI Slack Message Draft</h3>
          </div>

          <p className="mb-5 text-sm text-slate-400">
            Review and edit this message. It will only be posted after you confirm.
          </p>

          <div className="space-y-4">
            <div>
              <label htmlFor="slack-draft-channel" className="mb-2 block text-sm font-medium text-slate-300">
                Slack channel
              </label>
              <input
                id="slack-draft-channel"
                type="text"
                value={slackDraft.channel}
                onChange={(e) => updateSlackDraft("channel", e.target.value)}
                placeholder="new-channel"
                disabled={sendingSlack}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="slack-draft-message" className="mb-2 block text-sm font-medium text-slate-300">
                Message
              </label>
              <textarea
                id="slack-draft-message"
                value={slackDraft.message}
                onChange={(e) => updateSlackDraft("message", e.target.value)}
                rows={6}
                placeholder="Write your Slack message..."
                disabled={sendingSlack}
                className="w-full resize-y rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-sky-500 disabled:opacity-60"
              />
            </div>
          </div>

          {slackError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              <AlertCircle size={18} className="shrink-0" />
              {slackError}
            </div>
          )}

          {slackSuccess && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
              <CheckCircle2 size={18} className="shrink-0" />
              {slackSuccess}
            </div>
          )}

          <button
            onClick={handleSendSlackMessage}
            disabled={sendingSlack || !slackDraft.channel.trim() || !slackDraft.message.trim() || !!slackSuccess}
            className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sendingSlack ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Sending to Slack...
              </>
            ) : slackSuccess ? (
              <>
                <CheckCircle2 size={18} />
                Message Sent
              </>
            ) : (
              <>
                <Send size={18} />
                Confirm & Send to Slack
              </>
            )}
          </button>

          <p className="mt-3 text-xs text-slate-500">
            AgentHub asks for confirmation before posting the message to Slack.
          </p>
        </div>
      )}
    </section>
  );
}
