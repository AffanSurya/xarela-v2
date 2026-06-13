"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCcw, Loader2 } from "lucide-react";
import { triggerCryptoSync } from "@/app/(dashboard)/dashboard/crypto/actions";
import { useI18n } from "@/components/providers/I18nProvider";

export function SyncButton() {
  const { t } = useI18n();
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = async () => {
    setIsSyncing(true);
    await triggerCryptoSync();
    setIsSyncing(false);
  };

  return (
    <Button 
      variant="outline" 
      onClick={handleSync}
      disabled={isSyncing}
      className="border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 transition-all"
    >
      {isSyncing ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin text-emerald-400" />
      ) : (
        <RefreshCcw className="h-4 w-4 mr-2" />
      )}
      {isSyncing ? (t("dashboard.wealth.syncing") || "Syncing...") : (t("dashboard.wealth.sync_now") || "Sync Now")}
    </Button>
  );
}
