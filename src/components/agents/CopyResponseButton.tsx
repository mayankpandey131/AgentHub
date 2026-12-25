
"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface CopyResponseButtonProps {
  response: string;
}

export default function CopyResponseButton({
  response,
}: CopyResponseButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(response);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-violet-500 hover:bg-violet-500/10 hover:text-white"
    >
      {copied ? (
        <>
          <Check size={16} className="text-green-400" />
          Copied!
        </>
      ) : (
        <>
          <Copy size={16} />
          Copy Response
        </>
      )}
    </button>
  );
}
