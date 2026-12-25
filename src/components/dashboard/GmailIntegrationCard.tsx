
"use client";

import { useState } from "react";
import {
  Mail,
  CheckCircle2,
  Unplug,
  Loader2,
  ExternalLink,
} from "lucide-react";

type Props = {
  initialEmail: string | null;
};

export default function GmailIntegrationCard({
  initialEmail,
}: Props) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const connected = Boolean(email);

  async function disconnectGmail() {
    const confirmed = window.confirm(
      "Are you sure you want to disconnect your Gmail account?"
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "/api/integrations/google/disconnect",
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to disconnect Gmail."
        );
      }

      setEmail(null);
      setMessage("Gmail disconnected successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-white/10 bg-[#111827] p-6">

      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
          <Mail size={23} />
        </div>

        <div>
          <h2 className="text-lg font-semibold">
            Connected Integrations
          </h2>

          <p className="text-sm text-gray-400">
            Connect external applications with AgentHub.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-white/5 bg-[#0B1120] p-5">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
              <Mail size={25} />
            </div>

            <div>
              <h3 className="font-semibold">
                Gmail
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                Connect your Google account with AgentHub.
              </p>
            </div>

          </div>

          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
              connected
                ? "bg-green-500/10 text-green-400"
                : "bg-yellow-500/10 text-yellow-400"
            }`}
          >
            {connected ? "Connected" : "Not connected"}
          </span>

        </div>

        {connected && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-green-500/20 bg-green-500/5 p-3">
            <CheckCircle2
              size={17}
              className="shrink-0 text-green-400"
            />

            <p className="break-all text-sm text-gray-300">
              {email}
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">

          {connected ? (
            <button
              onClick={disconnectGmail}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Unplug size={16} />
              )}

              {loading ? "Disconnecting..." : "Disconnect Gmail"}
            </button>
          ) : (
            <a
              href="/api/integrations/google/connect"
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              <Mail size={16} />
              Connect Gmail
              <ExternalLink size={14} />
            </a>
          )}

        </div>

        {message && (
          <p className="mt-4 text-sm text-gray-300">
            {message}
          </p>
        )}

        <p className="mt-4 text-xs leading-5 text-gray-500">
          Your Google account credentials are stored securely.
          You can disconnect your account whenever you want.
        </p>

      </div>
    </section>
  );
}
