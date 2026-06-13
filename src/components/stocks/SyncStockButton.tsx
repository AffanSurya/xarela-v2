"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCcw, Loader2 } from "lucide-react";
import { triggerStockSync } from "@/app/(dashboard)/dashboard/stocks/actions";
import { useI18n } from "@/components/providers/I18nProvider";

export function SyncStockButton() {
  const { t } = useI18n();
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    setSyncing(true);
    await triggerStockSync();
    setSyncing(false);
  }

  return (
    <Button 
      variant="outline" 
      size="icon" 
      onClick={handleSync}
      disabled={syncing}
      className="bg-transparent border-white/10 text-zinc-400 hover:text-white hover:bg-white/5"
      title={t("dashboard.wealth.sync_market_prices") || "Sync Market Prices"}
    >
      {syncing ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <RefreshCcw className="h-4 w-4" />
      )}
    </Button>
  );
}
