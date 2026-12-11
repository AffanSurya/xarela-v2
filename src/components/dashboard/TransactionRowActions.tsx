"use client";

import React, { useTransition } from "react";
import { Trash2, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteTransactionAction, togglePlannedPurchaseAction } from "@/actions/transaction";

interface TransactionRowActionsProps {
  transactionId: string;
  type?: string;
  isPlannedPurchase?: boolean;
}

export function TransactionRowActions({ transactionId, type, isPlannedPurchase = false }: TransactionRowActionsProps) {
  const [isPending, startTransition] = useTransition();

  const handleTogglePlanned = () => {
    startTransition(async () => {
      await togglePlannedPurchaseAction(transactionId, !isPlannedPurchase);
    });
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this transaction? This will affect your wallet balance.")) {
      startTransition(async () => {
        await deleteTransactionAction(transactionId);
      });
    }
  };

  return (
    <div className="flex items-center gap-1 ml-2">
      {type === "EXPENSE" && (
        <Button
          size="icon"
          variant="ghost"
          onClick={handleTogglePlanned}
          disabled={isPending}
          title={isPlannedPurchase ? "Ubah ke pengeluaran rutin" : "Tandai sebagai pembelian terencana (di luar budget)"}
          className={`h-8 w-8 rounded-full transition-colors ${
            isPlannedPurchase
              ? "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20"
              : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5"
          }`}
        >
          <Target className="h-4 w-4" />
        </Button>
      )}
      <Button
        size="icon"
        variant="ghost"
        onClick={handleDelete}
        disabled={isPending}
        className="h-8 w-8 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-full transition-colors"
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </Button>
    </div>
  );
}
