"use client";

import React, { useEffect, useState } from "react";
import { usePrivacy } from "@/providers/PrivacyProvider";

interface PrivacyMaskProps {
  value: React.ReactNode;
}

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}|:<>?-=[];,./";

function CipherText({ text }: { text: string }) {
  const [cipher, setCipher] = useState(text);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isHovered) {
      setCipher(text);
      return;
    }

    const interval = setInterval(() => {
      let scrambled = "";
      for (let i = 0; i < text.length; i++) {
        // Keep spaces and basic separators intact for formatting structure
        if (text[i] === " " || text[i] === "," || text[i] === ".") {
          scrambled += text[i];
        } else {
          scrambled += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }
      setCipher(scrambled);
    }, 60); // Scramble every 60ms

    return () => clearInterval(interval);
  }, [text, isHovered]);

  return (
    <span 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`font-mono transition-colors duration-300 ${
        isHovered ? "" : "text-emerald-500 cursor-crosshair"
      }`}
    >
      {cipher}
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
      <span className="font-mono text-emerald-500 cursor-crosshair">
        {"!@#$%^&*".substring(0, 8)}
      </span>
    );
  }

  return <>{value}</>;
}
