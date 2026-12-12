"use client";

import React, { useState, useTransition } from "react";
import { MoreHorizontal, Star, Pencil, Trash2, CheckCircle2, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateWalletAction, deleteWalletAction, adjustWalletBalanceAction } from "@/actions/wallet";
import { Switch } from "@/components/ui/switch";
import { CurrencyInput } from "@/components/ui/currency-input";
import { formatCurrency } from "@/lib/format";

interface WalletCardActionsProps {
  walletId: string;
  walletName: string;
  isDefault: boolean;
  isLiquid: boolean;
  currentBalance?: string | number;
  userCurrency?: string;
}

export function WalletCardActions({ walletId, walletName, isDefault, isLiquid, currentBalance = 0, userCurrency = "IDR" }: WalletCardActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [actualBalance, setActualBalance] = useState(String(currentBalance ?? 0));
  const [newName, setNewName] = useState(walletName);
  const [newIsLiquid, setNewIsLiquid] = useState(isLiquid);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSetPrimary = () => {
    if (isDefault) return;
    startTransition(async () => {
      await updateWalletAction({ id: walletId, name: walletName, isDefault: true, isLiquid: isLiquid });
    });
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setErrorMsg("Name cannot be empty");
      return;
    }
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateWalletAction({ id: walletId, name: newName, isDefault, isLiquid: newIsLiquid });
      if (res.success) {
        setIsRenameOpen(false);
      } else {
        setErrorMsg(res.error?.message || "Failed to update");
      }
    });
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(actualBalance);
    if (isNaN(parsed) || parsed < 0) {
      setErrorMsg("Saldo harus berupa angka 0 atau lebih.");
      return;
    }
    setErrorMsg(null);
    startTransition(async () => {
      const res = await adjustWalletBalanceAction({
        walletId,
        actualBalance: parsed,
      });
      if (res.success) {
        setIsAdjustOpen(false);
      } else {
        setErrorMsg(res.error?.message || "Gagal menyesuaikan saldo.");
      }
    });
  };

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${walletName}? This action cannot be undone.`)) {
      startTransition(async () => {
        await deleteWalletAction(walletId);
      });
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        } />
        <DropdownMenuContent align="end" className="w-48 bg-zinc-950 border-white/10 text-zinc-300">
          {!isDefault && (
            <DropdownMenuItem 
              className="gap-2 cursor-pointer focus:bg-white/5 focus:text-white"
              onClick={handleSetPrimary}
              disabled={isPending}
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Set as Primary
            </DropdownMenuItem>
          )}
          
          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-white/5 focus:text-white"
            onClick={() => {
              setActualBalance(String(currentBalance ?? 0));
              setErrorMsg(null);
              setIsAdjustOpen(true);
            }}
            disabled={isPending}
          >
            <Scale className="h-4 w-4 text-emerald-400" />
            Sesuaikan Saldo
          </DropdownMenuItem>

          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-white/5 focus:text-white"
            onClick={() => setIsRenameOpen(true)}
            disabled={isPending}
          >
            <Pencil className="h-4 w-4" />
            Edit Wallet
          </DropdownMenuItem>

          <DropdownMenuSeparator className="bg-white/10" />
          
          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-rose-500/20 text-rose-400 focus:text-rose-400"
            onClick={handleDelete}
            disabled={isPending}
          >
            <Trash2 className="h-4 w-4" />
            Delete Wallet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isRenameOpen} onOpenChange={(open) => { setIsRenameOpen(open); setErrorMsg(null); setNewName(walletName); setNewIsLiquid(isLiquid); }}>
        <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-100">Edit Wallet</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRename} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Wallet Name</label>
              <input
                type="text"
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                disabled={isPending}
              />
            </div>
            
            <div className="flex items-center justify-between py-2 border border-white/5 bg-black/20 rounded-xl px-4">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold text-zinc-200">Liquid Asset</label>
                <p className="text-xs text-zinc-500">Include in total available balance</p>
              </div>
              <Switch
                checked={newIsLiquid}
                onCheckedChange={setNewIsLiquid}
                disabled={isPending}
              />
            </div>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                {errorMsg}
              </div>
            )}
            <div className="pt-2 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsRenameOpen(false)} disabled={isPending} className="hover:bg-white/5">Cancel</Button>
              <Button type="submit" disabled={isPending} className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl px-6">
                {isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAdjustOpen} onOpenChange={(open) => { setIsAdjustOpen(open); setErrorMsg(null); }}>
        <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-100">Sesuaikan Saldo</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdjustBalance} className="space-y-4 pt-2">
            <div className="p-3 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between text-xs">
              <span className="text-zinc-400">Saldo tercatat ({walletName}):</span>
              <span className="font-mono tabular-nums font-semibold text-zinc-200">
                {formatCurrency(currentBalance, userCurrency)}
              </span>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Saldo Asli di Bank / Dompet</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm font-medium">Rp</span>
                <CurrencyInput
                  placeholder="0"
                  className="w-full bg-black border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50 font-mono tabular-nums"
                  value={actualBalance}
                  onValueChange={(values) => setActualBalance(values.value)}
                  disabled={isPending}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Sistem akan otomatis menyesuaikan saldo dan mencatat transaksi penyesuaian selisihnya.
              </p>
            </div>
            {errorMsg && (
              <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsAdjustOpen(false)} className="text-zinc-400 hover:text-white rounded-xl">
                Batal
              </Button>
              <Button type="submit" disabled={isPending} className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl">
                {isPending ? "Menyimpan..." : "Simpan Saldo"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
