"use client";

import React, { useState } from "react";
import { LayoutDashboard, PieChart, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

import { useI18n } from "@/components/providers/I18nProvider";

interface DashboardTabsProps {
  overviewTab: React.ReactNode;
  analyticsTab: React.ReactNode;
  liabilitiesTab: React.ReactNode;
}

type TabType = "overview" | "analytics" | "liabilities";

export function DashboardTabs({ overviewTab, analyticsTab, liabilitiesTab }: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="flex justify-center md:justify-start">
        <div className="inline-flex bg-zinc-900/50 border border-white/5 p-1 rounded-2xl items-center backdrop-blur-md">
          <button
            onClick={() => setActiveTab("overview")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300",
              activeTab === "overview" 
                ? "bg-emerald-500/20 text-emerald-400 shadow-sm border border-emerald-500/20" 
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
            )}
          >
            <LayoutDashboard className="h-4 w-4" />
            {t("dashboard.tabs.overview")}
          </button>
          
          <button
            onClick={() => setActiveTab("analytics")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300",
              activeTab === "analytics" 
                ? "bg-blue-500/20 text-blue-400 shadow-sm border border-blue-500/20" 
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
            )}
          >
            <PieChart className="h-4 w-4" />
            {t("dashboard.tabs.analytics")}
          </button>

          <button
            onClick={() => setActiveTab("liabilities")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300",
              activeTab === "liabilities" 
                ? "bg-violet-500/20 text-violet-400 shadow-sm border border-violet-500/20" 
                : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
            )}
          >
            <Landmark className="h-4 w-4" />
            {t("dashboard.tabs.liabilities")}
          </button>
        </div>
      </div>

      <div className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <div className={cn("grid grid-flow-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6 sm:gap-4", activeTab !== "overview" && "hidden")}>
          {overviewTab}
        </div>
        <div className={cn("grid grid-flow-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6 sm:gap-4", activeTab !== "analytics" && "hidden")}>
          {analyticsTab}
        </div>
        <div className={cn("grid grid-flow-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-6 sm:gap-4", activeTab !== "liabilities" && "hidden")}>
          {liabilitiesTab}
        </div>
      </div>
    </div>
  );
}
