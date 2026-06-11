"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { generateWalletInviteAction } from "@/actions/wallet";
import { Users, Copy, Check, Loader2, Link as LinkIcon } from "lucide-react";

export function ShareWalletModal({ walletId, walletName }: { walletId: string, walletName: string }): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateLink = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await generateWalletInviteAction(walletId, "EDITOR");
      if (res.success) {
        if (res.data) {
          // Construct the full URL
          const url = `${window.location.origin}/invite/${res.data}`;
          setInviteLink(url);
        }
      } else {
        setErrorMsg(res.error?.message || "Failed to generate invite link.");
      }
    });
  };

  const handleCopy = () => {
    if (inviteLink) {
      navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); if (!open) setInviteLink(null); }}>
      <DialogTrigger render={
        <Button size="sm" variant="outline" className="border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs flex items-center gap-1.5 rounded-xl">
          <Users className="h-3 w-3" />
          Share
        </Button>
      } />
      
      <DialogContent className="bg-zinc-950 border border-white/10 text-white sm:max-w-[425px] rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-400" />
            Share Wallet
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <p className="text-sm text-zinc-400 leading-relaxed">
            Invite your partner or family member to co-manage <strong className="text-zinc-200">{walletName}</strong>. They will be able to view and add transactions.
          </p>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {!inviteLink ? (
            <div className="pt-4 flex justify-center">
              <Button 
                onClick={handleGenerateLink}
                disabled={isPending}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white rounded-xl py-6 flex items-center gap-2"
              >
                {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <LinkIcon className="h-5 w-5" />}
                Generate Invite Link
              </Button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <label className="text-xs font-semibold text-zinc-400">Invite Link (Valid for 7 days)</label>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  readOnly 
                  value={inviteLink}
                  className="flex-1 bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-xs text-blue-400 font-mono focus:outline-none"
                />
                <Button 
                  onClick={handleCopy}
                  className={`rounded-xl px-4 py-6 transition-all ${copied ? 'bg-emerald-500 hover:bg-emerald-600 text-black' : 'bg-zinc-800 hover:bg-zinc-700 text-white'}`}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-[10px] text-zinc-500 text-center mt-2">
                Send this link securely. Anyone with this link can accept the invite.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
