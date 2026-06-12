"use client";

import { usePrivacy } from "@/providers/PrivacyProvider";
import { Eye, EyeOff } from "lucide-react";

export function PrivacyToggle() {
  const { isPrivate, togglePrivacy } = usePrivacy();

  return (
    <button
      onClick={togglePrivacy}
      className="p-1.5 text-zinc-400 hover:text-zinc-100 transition-colors rounded-lg hover:bg-white/5"
      title={isPrivate ? "Show Balances" : "Hide Balances"}
      aria-label="Toggle Privacy Mode"
      aria-pressed={isPrivate}
    >
      {isPrivate ? (
        <EyeOff className="h-5 w-5" />
      ) : (
        <Eye className="h-5 w-5" />
      )}
    </button>
  );
}
