"use client";

import React from "react";
import { usePrivacy } from "@/providers/PrivacyProvider";
import { DecryptReveal } from "@/components/canvasui/DecryptReveal";

interface PrivacyMaskProps {
  value: React.ReactNode;
}

/**
 * A Client Component wrapper that hides sensitive text based on global privacy state.
 * This is safe to use within Server Components since it only accepts a value prop.
 */
export function PrivacyMask({ value }: PrivacyMaskProps) {
  const { isPrivate } = usePrivacy();

  if (isPrivate) {
    return (
      <DecryptReveal className="inline-block">
        <span>{value}</span>
      </DecryptReveal>
    );
  }

  return <>{value}</>;
}
