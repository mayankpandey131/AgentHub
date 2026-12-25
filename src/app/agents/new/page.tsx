
"use client";

import { useState } from "react";
import {
  Bot,
  ArrowLeft,
  Loader2,
  Sparkles,
  Zap,
  Globe,
} from "lucide-react";
import Link from "next/link";

export default function CreateAgentPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");

  // AI Provider and Model
  const [provider, setProvider] = useState("GROQ");
  const [model, setModel] = useState("openai/gpt-oss-20b");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  // Change model when provider changes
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
    setIsError(false);

    try {
      const response = await fetch("/api/agents", {
        method: "POST",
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

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to create agent"
        );
      }

      setMessage("Agent created successfully!");

      setName("");
      setDescription("");
      setSystemPrompt("");
      setProvider("GROQ");
      setModel("openai/gpt-oss-20b");

    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0B1120] px-6 py-10 text-white">

      <div className="mx-auto max-w-3xl">

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">

          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-violet-600">
            <Bot size={30} />
          </div>

          <h1 className="text-3xl font-bold">
            Create AI Agent
          </h1>

          <p className="mt-2 text-gray-400">
            Configure your own intelligent AI assistant.
          </p>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-white/10 bg-[#111827] p-7"
        >

          {/* Agent Name */}
          <div>

            <label className="mb-2 block text-sm font-medium">
              Agent Name *
            </label>

            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: Job Finder"
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 outline-none focus:border-violet-500"
            />

          </div>

          {/* Description */}
          <div>

            <label className="mb-2 block text-sm font-medium">
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will your agent do?"
              rows={3}
              maxLength={500}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 outline-none focus:border-violet-500"
            />

          </div>

          {/* System Prompt */}
          <div>

            <label className="mb-2 block text-sm font-medium">
              System Prompt *
            </label>

            <textarea
              required
              maxLength={10000}
              value={systemPrompt}
              onChange={(e) =>
                setSystemPrompt(e.target.value)
              }
              placeholder="You are an AI assistant that helps users find relevant jobs..."
              rows={6}
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 outline-none focus:border-violet-500"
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

                  <Zap
                    size={24}
                    className="text-yellow-400"
                  />

                  {provider === "GROQ" && (
                    <span className="text-xs text-violet-400">
                      Selected
                    </span>
                  )}

                </div>

                <h3 className="font-semibold">
                  Groq
                </h3>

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

                  <Globe
                    size={24}
                    className="text-blue-400"
                  />

                  {provider === "OPENROUTER" && (
                    <span className="text-xs text-violet-400">
                      Selected
                    </span>
                  )}

                </div>

                <h3 className="font-semibold">
                  OpenRouter
                </h3>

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
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
              className="w-full rounded-lg border border-white/10 bg-[#1F2937] px-4 py-3 outline-none focus:border-violet-500"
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

          {/* Success / Error Message */}
          {message && (
            <div
              className={`rounded-lg p-3 text-sm ${
                isError
                  ? "bg-red-500/10 text-red-400"
                  : "bg-green-500/10 text-green-400"
              }`}
            >
              {message}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 font-semibold transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {loading ? (
              <>
                <Loader2
                  size={18}
                  className="animate-spin"
                />
                Creating Agent...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Create Agent
              </>
            )}

          </button>

        </form>

      </div>

    </main>
  );
}
