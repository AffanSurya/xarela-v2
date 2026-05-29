"use client";

import React, { useTransition } from "react";
import { Trash2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteSubscriptionAction } from "@/actions/subscription";

interface SubscriptionRowActionsProps {
  subscriptionId: string;
}

export function SubscriptionRowActions({ subscriptionId }: SubscriptionRowActionsProps) {
  const [isPending, startTransition] = useTransition();

  const handleCancel = () => {
    if (window.confirm("Are you sure you want to stop tracking this subscription?")) {
      startTransition(async () => {
        await deleteSubscriptionAction(subscriptionId);
      });
    }
  };

  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={handleCancel}
      disabled={isPending}
      className="h-8 w-8 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-full transition-colors ml-2"
      title="Stop Tracking Subscription"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
    </Button>
  );
}
