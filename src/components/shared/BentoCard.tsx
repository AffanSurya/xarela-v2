import { cn } from "@/lib/utils";
import React from "react";

interface BentoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function BentoCard({ children, className, ...props }: BentoCardProps) {
  return (
    <div
      className={cn(
        "bg-zinc-900/60 backdrop-blur-md rounded-2xl border border-white/10 p-6 transition-all duration-300 hover:border-white/20 hover:bg-zinc-900/80",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
