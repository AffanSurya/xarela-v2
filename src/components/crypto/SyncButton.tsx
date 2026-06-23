"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCcw, Loader2 } from "lucide-react";
import { triggerCryptoSync, triggerCryptoPriceUpdate } from "@/app/(dashboard)/dashboard/crypto/actions";
import { useI18n } from "@/components/providers/I18nProvider";

export function SyncButton() {
  const { t } = useI18n();
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPriceSyncing, setIsPriceSyncing] = useState(false);

  const handleSync = async () => {
    setIsSyncing(true);
    await triggerCryptoSync();
    setIsSyncing(false);
  };

  const handlePriceSync = async () => {
    setIsPriceSyncing(true);
    await triggerCryptoPriceUpdate();
    setIsPriceSyncing(false);
  };

  useEffect(() => {
    // Auto-refresh ONLY prices every 3 minutes while the page is open to save Alchemy RPC limits
    const interval = setInterval(() => {
      triggerCryptoPriceUpdate();
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
      <Button 
        variant="outline" 
        onClick={handlePriceSync}
        disabled={isPriceSyncing || isSyncing}
        className="w-full sm:w-auto border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 transition-all"
      >
        {isPriceSyncing ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin text-emerald-400" />
        ) : (
          <RefreshCcw className="h-4 w-4 mr-2" />
        )}
        {isPriceSyncing ? "Updating..." : "Update Prices"}
      </Button>

      <Button 
        variant="outline" 
        onClick={handleSync}
        disabled={isSyncing || isPriceSyncing}
        className="w-full sm:w-auto border-white/10 text-zinc-300 hover:text-white bg-zinc-900/50 transition-all"
      >
        {isSyncing ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin text-emerald-400" />
        ) : (
          <RefreshCcw className="h-4 w-4 mr-2" />
        )}
        {isSyncing ? "Syncing..." : "Full Sync"}
      </Button>
    </div>
  );
}
