"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addCryptoConnection } from "@/app/(dashboard)/dashboard/crypto/actions";
import { Plus, Loader2 } from "lucide-react";

export function ConnectModal() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [provider, setProvider] = useState("EVM");

  const isExchange = provider === "BINANCE" || provider === "BYBIT";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("provider", provider);
    
    const res = await addCryptoConnection(formData);
    setLoading(false);
    
    if (res.success) {
      setOpen(false);
    } else {
      alert("Failed to add connection: " + res.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="bg-white text-black hover:bg-zinc-200">
          <Plus className="h-4 w-4 mr-2" /> Connect Wallet/Exchange
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-zinc-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Add Crypto Connection</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Provider</label>
            <select 
              value={provider} 
              onChange={(e) => setProvider(e.target.value)}
              className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-white/10 bg-zinc-900 px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-white/20 disabled:cursor-not-allowed disabled:opacity-50 text-white [&>option]:bg-zinc-900"
            >
              <option value="EVM">Ethereum / EVM Wallet</option>
              <option value="TON">TON Wallet (Tonkeeper)</option>
              <option value="BINANCE">Binance (Read-only API)</option>
              <option value="BYBIT">Bybit (Read-only API)</option>
              <option value="SOLANA">Solana Wallet</option>
              <option value="OTHER">Other Provider</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Connection Name</label>
            <Input name="providerName" placeholder="e.g. My Main Wallet" required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
          </div>

          {isExchange ? (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">API Key</label>
                <Input name="apiKey" required className="bg-zinc-900 border-white/10 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-300">API Secret</label>
                <Input name="apiSecret" type="password" required className="bg-zinc-900 border-white/10 text-white" />
              </div>
              <p className="text-xs text-zinc-500">Your keys are encrypted using AES-256 before saving. Always use Read-Only permissions!</p>
            </>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Wallet Address / Identifier</label>
              <Input name="address" placeholder="0x..." required className="bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500" />
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Connect"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
