import React from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className = "" }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/10 rounded-xl bg-white/5 relative overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
      <Icon className="h-8 w-8 text-zinc-500 mb-3 relative z-10" />
      <h3 className="text-sm font-semibold text-zinc-200 relative z-10">{title}</h3>
      <p className="text-xs text-zinc-500 mt-1 max-w-[250px] mb-4 relative z-10">
        {description}
      </p>
      {action && <div className="relative z-10">{action}</div>}
    </div>
  );
}
