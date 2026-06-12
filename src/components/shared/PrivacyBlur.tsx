"use client";

import React from "react";
import { usePrivacy } from "@/providers/PrivacyProvider";

interface PrivacyBlurProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * A Client Component wrapper that blurs its children based on the global privacy state.
 * Excellent for obscuring charts, preventing data leakage via tooltips or axes.
 */
export function PrivacyBlur({ children, className = "" }: PrivacyBlurProps) {
  const { isPrivate } = usePrivacy();

  return (
    <div 
      className={`transition-all duration-300 ${
        isPrivate 
          ? "blur-[8px] select-none pointer-events-none opacity-60" 
          : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
