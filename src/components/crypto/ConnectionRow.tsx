"use client";

import React, { useTransition } from "react";
import { formatCurrency } from "@/lib/format";
import { Wallet, Trash2, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { removeCryptoConnection, removeCryptoAsset } from "@/app/(dashboard)/dashboard/crypto/actions";
import { useI18n } from "@/components/providers/I18nProvider";
import { AddCryptoAssetModal } from "./AddCryptoAssetModal";

interface CryptoAsset {
  id: string;
  connectionId: string;
  symbol: string;
  balance: string;
  fiatValue: string;
}

interface Connection {
  id: string;
  provider: string;
  providerName: string;
  address: string | null;
  apiKey: string | null;
}

interface ConnectionRowProps {
  connection: Connection;
  assets: CryptoAsset[];
  userCurrency: string;
  toUsdRate?: number;
}

function formatCryptoBalance(balanceStr: string): string {
  const num = parseFloat(balanceStr);
  if (isNaN(num) || num === 0) return "0";
  
  // Format with thousand separators and max 6 decimal places to avoid overly long strings
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 8,
    minimumFractionDigits: 0,
  }).format(num);
}

export function ConnectionRow({ connection, assets, userCurrency, toUsdRate = 1 }: ConnectionRowProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const connTotal = assets.reduce((sum, a) => sum + Number(a.fiatValue), 0);
  const usdTotal = connTotal * toUsdRate;
  const isManual = !connection.address && !connection.apiKey;

  const handleRemove = () => {
    if (!confirm(t("dashboard.wealth.confirm_remove_connection") || `Remove connection "${connection.providerName}"? All associated assets will also be deleted.`)) return;
    startTransition(async () => {
      await removeCryptoConnection(connection.id);
    });
  };

  return (
    <div className="p-4 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
          <Wallet className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-zinc-100 flex items-center gap-2 truncate">
            {connection.providerName}
            {isManual && <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0">Manual</span>}
          </h3>
          <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1 truncate">
            <span className="font-mono truncate">{connection.provider}</span>
            {connection.address && (
              <>
                <span className="w-1 h-1 rounded-full bg-zinc-700 shrink-0" />
                <span className="font-mono truncate">{connection.address.slice(0, 6)}...{connection.address.slice(-4)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto mt-2 sm:mt-0 pt-4 sm:pt-0 border-t border-white/5 sm:border-t-0">
        <div className="text-left sm:text-right overflow-hidden">
          <div className="font-mono font-bold tracking-tight text-zinc-100 flex flex-col items-start sm:items-end">
            <PrivacyMask value={formatCurrency(connTotal.toString(), userCurrency)} />
            {userCurrency !== "USD" && (
              <span className="text-xs text-zinc-500 font-normal">
                ≈ <PrivacyMask value={formatCurrency(usdTotal.toString(), "USD")} />
              </span>
            )}
          </div>
          <div className="text-xs text-zinc-500 flex flex-wrap gap-2 justify-start sm:justify-end mt-1">
            {assets.length > 0
              ? assets.map(a => (
                  <div key={a.id} className="flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded-full whitespace-nowrap">
                    <PrivacyMask value={`${formatCryptoBalance(a.balance)} ${a.symbol}`} />
                    {isManual && (
                      <button 
                        onClick={() => startTransition(() => { removeCryptoAsset(a.id) })}
                        className="ml-1 text-zinc-500 hover:text-rose-400"
                        title="Delete Asset"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))
              : (t("dashboard.wealth.no_assets_synced") || "No assets")}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isManual && <AddCryptoAssetModal connectionId={connection.id} />}
          <Button
            size="sm"
            variant="ghost"
            onClick={handleRemove}
            disabled={isPending}
            className="text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
