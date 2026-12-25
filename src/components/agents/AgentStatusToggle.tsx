
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Power } from "lucide-react";

interface AgentStatusToggleProps {
  agentId: string;
  currentStatus: string;
}

export default function AgentStatusToggle({
  agentId,
  currentStatus,
}: AgentStatusToggleProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isActive = currentStatus === "ACTIVE";

  const handleToggle = async () => {
    try {
      setLoading(true);
      setError("");

      const newStatus = isActive ? "INACTIVE" : "ACTIVE";

      const response = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update status");
      }

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleToggle}
        disabled={loading}
        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
          isActive
            ? "bg-red-500/10 text-red-500 hover:bg-red-500/20"
            : "bg-green-500/10 text-green-500 hover:bg-green-500/20"
        }`}
      >
        <Power size={16} />

        {loading
          ? "Updating..."
          : isActive
            ? "Deactivate Agent"
            : "Activate Agent"}
      </button>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
