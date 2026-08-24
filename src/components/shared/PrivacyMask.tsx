"use client";

import React, { useEffect, useState } from "react";
import { usePrivacy } from "@/providers/PrivacyProvider";

interface PrivacyMaskProps {
  value: React.ReactNode;
}

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}|:<>?-=[];,./";

function CipherText({ text }: { text: string }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <span 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="inline-grid cursor-pointer"
    >
      <span 
        className={`col-start-1 row-start-1 transition-opacity duration-300 ${
          isHovered ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {text}
      </span>
      <span 
        className={`col-start-1 row-start-1 text-zinc-500 tracking-widest transition-opacity duration-300 ${
          isHovered ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        ••••••••
      </span>
    </span>
  );
}

/**
 * A Client Component wrapper that hides sensitive text based on global privacy state.
 * This is safe to use within Server Components since it only accepts a value prop.
 */
export function PrivacyMask({ value }: PrivacyMaskProps) {
  const { isPrivate } = usePrivacy();

  if (isPrivate) {
    if (typeof value === "string" || typeof value === "number") {
      return <CipherText text={String(value)} />;
    }
    // Fallback if value is a complex ReactNode
    return (
      <span className="text-zinc-500 cursor-pointer tracking-widest">
        ••••••••
      </span>
    );
  }

  return <>{value}</>;
}
