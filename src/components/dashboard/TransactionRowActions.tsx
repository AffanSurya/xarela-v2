"use client";

import React, { useTransition } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteTransactionAction } from "@/actions/transaction";

interface TransactionRowActionsProps {
  transactionId: string;
}

export function TransactionRowActions({ transactionId }: TransactionRowActionsProps) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this transaction? This will affect your wallet balance.")) {
      startTransition(async () => {
        await deleteTransactionAction(transactionId);
      });
    }
  };

  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={handleDelete}
      disabled={isPending}
      className="h-8 w-8 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-full transition-colors ml-4"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </Button>
  );
}
