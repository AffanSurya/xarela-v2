"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { acceptWalletInviteAction } from "@/actions/wallet";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function AcceptInviteButton({ token }: { token: string }) {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const router = useRouter();

  const handleAccept = () => {
    startTransition(async () => {
      const res = await acceptWalletInviteAction(token);
      if (res.success) {
        router.push("/dashboard");
      } else {
        setErrorMsg(res.error?.message || "Failed to accept invite.");
      }
    });
  };

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm rounded-xl">
          {errorMsg}
        </div>
      )}
      <Button 
        onClick={handleAccept}
        disabled={isPending}
        className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl py-6"
      >
        {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Accept & Go to Dashboard"}
      </Button>
    </div>
  );
}
