"use client";

import React, { useTransition } from "react";
import { formatCurrency } from "@/lib/format";
import { Wallet, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { removeCryptoConnection } from "@/app/(dashboard)/dashboard/crypto/actions";
import { useI18n } from "@/components/providers/I18nProvider";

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
}

interface ConnectionRowProps {
  connection: Connection;
  assets: CryptoAsset[];
  userCurrency: string;
}

export function ConnectionRow({ connection, assets, userCurrency }: ConnectionRowProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const connTotal = assets.reduce((sum, a) => sum + Number(a.fiatValue), 0);

  const handleRemove = () => {
    if (!confirm(t("dashboard.wealth.confirm_remove_connection", { name: connection.providerName }) || `Remove connection "${connection.providerName}"? All associated assets will also be deleted.`)) return;
    startTransition(async () => {
      await removeCryptoConnection(connection.id);
    });
  };

  return (
    <div className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-bold text-zinc-100">{connection.providerName}</h3>
          <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
            <span className="font-mono">{connection.provider}</span>
            {connection.address && (
              <>
                <span className="w-1 h-1 rounded-full bg-zinc-700" />
                <span className="font-mono">{connection.address.slice(0, 6)}...{connection.address.slice(-4)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="font-mono font-bold tracking-tight text-zinc-100">
            <PrivacyMask value={formatCurrency(connTotal.toString(), userCurrency)} />
          </div>
          <div className="text-xs text-zinc-500">
            {assets.length > 0
              ? <PrivacyMask value={assets.map(a => `${Number(a.balance).toFixed(4)} ${a.symbol}`).join(", ")} />
              : (t("dashboard.wealth.no_assets_synced") || "No assets synced yet")}
          </div>
        </div>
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
  );
}
