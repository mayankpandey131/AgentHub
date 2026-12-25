
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Bot,
  Zap,
  Globe,
} from "lucide-react";

interface EditAgentFormProps {
  agent: {
    id: string;
    name: string;
    description: string | null;
    systemPrompt: string;
    provider: string;
    model: string;
  };
}

export default function EditAgentForm({
  agent,
}: EditAgentFormProps) {
  const router = useRouter();

  const [name, setName] = useState(agent.name);
  const [description, setDescription] = useState(
    agent.description || ""
  );
  const [systemPrompt, setSystemPrompt] = useState(
    agent.systemPrompt
  );

  const [provider, setProvider] = useState(
    agent.provider || "GROQ"
  );

  const [model, setModel] = useState(agent.model);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Change model according to provider
  function handleProviderChange(newProvider: string) {
    setProvider(newProvider);

    if (newProvider === "GROQ") {
      setModel("openai/gpt-oss-20b");
    } else {
      setModel("openrouter/free");
    }
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/agents/${agent.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
          systemPrompt,
          provider,
          model,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Update failed.");
        return;
      }

      router.push(`/agents/${agent.id}`);
      router.refresh();

    } catch {
      setMessage("Something went wrong. Please try again.");

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B1120] px-6 py-10 text-white">

      <div className="mx-auto max-w-3xl">

        <Link
          href={`/agents/${agent.id}`}
          className="mb-8 inline-flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Agent
        </Link>

        <div className="mb-8 flex items-center gap-4">

          <div className="rounded-xl bg-violet-600/20 p-4">
            <Bot size={30} className="text-violet-400" />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Edit AI Agent
            </h1>

            <p className="mt-1 text-gray-400">
              Update your agent configuration.
            </p>
          </div>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-xl border border-white/10 bg-[#111827] p-6"
        >

          {/* Agent Name */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Agent Name *
            </label>

            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 text-white outline-none focus:border-violet-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              Description
            </label>

            <textarea
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 text-white outline-none focus:border-violet-500"
            />
          </div>

          {/* System Prompt */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              System Prompt *
            </label>

            <textarea
              rows={7}
              required
              maxLength={10000}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 text-white outline-none focus:border-violet-500"
            />

            <p className="mt-2 text-xs text-gray-500">
              Define the instructions and behaviour of your AI agent.
            </p>
          </div>

          {/* AI Provider */}
          <div>
            <label className="mb-3 block text-sm font-medium">
              AI Provider *
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              {/* Groq */}
              <button
                type="button"
                onClick={() => handleProviderChange("GROQ")}
                className={`rounded-xl border p-4 text-left transition ${
                  provider === "GROQ"
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-white/10 bg-[#1F2937] hover:border-white/30"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <Zap size={24} className="text-yellow-400" />

                  {provider === "GROQ" && (
                    <span className="text-xs text-violet-400">
                      Selected
                    </span>
                  )}
                </div>

                <h3 className="font-semibold">Groq</h3>

                <p className="mt-1 text-xs text-gray-400">
                  Fast AI inference and responses.
                </p>
              </button>

              {/* OpenRouter */}
              <button
                type="button"
                onClick={() =>
                  handleProviderChange("OPENROUTER")
                }
                className={`rounded-xl border p-4 text-left transition ${
                  provider === "OPENROUTER"
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-white/10 bg-[#1F2937] hover:border-white/30"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <Globe size={24} className="text-blue-400" />

                  {provider === "OPENROUTER" && (
                    <span className="text-xs text-violet-400">
                      Selected
                    </span>
                  )}
                </div>

                <h3 className="font-semibold">OpenRouter</h3>

                <p className="mt-1 text-xs text-gray-400">
                  Access multiple AI models through one API.
                </p>
              </button>

            </div>
          </div>

          {/* AI Model */}
          <div>
            <label className="mb-2 block text-sm font-medium">
              AI Model *
            </label>

            <select
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 text-white outline-none focus:border-violet-500"
            >
              {provider === "GROQ" ? (
                <option value="openai/gpt-oss-20b">
                  GPT OSS 20B
                </option>
              ) : (
                <option value="openrouter/free">
                  OpenRouter Free Models
                </option>
              )}
            </select>

            <p className="mt-2 text-xs text-gray-500">
              {provider === "GROQ"
                ? "Using Groq's GPT OSS 20B model."
                : "OpenRouter automatically selects an available free model."}
            </p>
          </div>

          {/* Message */}
          {message && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {message}
            </p>
          )}

          {/* Buttons */}
          <div className="flex flex-wrap gap-3 border-t border-white/10 pt-5">

            <button
              type="submit"
              disabled={
                loading ||
                !name.trim() ||
                !systemPrompt.trim()
              }
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
            >
              <Save size={18} />

              {loading ? "Saving..." : "Save Changes"}
            </button>

            <Link
              href={`/agents/${agent.id}`}
              className="rounded-lg border border-white/10 px-5 py-3 text-center text-gray-300 hover:bg-white/5"
            >
              Cancel
            </Link>

          </div>

        </form>

      </div>

    </main>
  );
}
