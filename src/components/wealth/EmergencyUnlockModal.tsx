"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";
import { unlockEmergencyFundAction } from "@/actions/emergency-fund";
import { useI18n } from "@/components/providers/I18nProvider";

interface EmergencyUnlockModalProps {
  goalId: string;
}

export function EmergencyUnlockModal({ goalId }: EmergencyUnlockModalProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const CONFIRMATION_PHRASE = "SAYA SEDANG DARURAT";

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText !== CONFIRMATION_PHRASE) {
      setErrorMsg(`Harap ketik: "${CONFIRMATION_PHRASE}"`);
      return;
    }
    
    if (!reason.trim()) {
      setErrorMsg("Harap pilih atau tulis alasan pencairan.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await unlockEmergencyFundAction(goalId, reason);
      if (res.success) {
        setIsOpen(false);
        setReason("");
        setConfirmText("");
      } else {
        setErrorMsg(res.error?.message || "Gagal mencairkan dana darurat.");
      }
    });
  };

  const presetReasons = [
    "Biaya Medis / Rumah Sakit",
    "Terkena PHK / Kehilangan Pekerjaan",
    "Perbaikan Darurat (Kendaraan/Rumah)",
    "Bencana Alam / Musibah"
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        <Button 
          variant="outline" 
          size="sm" 
          className="mt-3 w-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border-rose-500/30 hover:border-rose-500/50 font-bold tracking-wide rounded-xl transition-all"
        />
      }>
        <AlertTriangle className="h-4 w-4 mr-2" />
        Deklarasikan Darurat (Unlock Funds)
      </DialogTrigger>
      
      <DialogContent className="bg-zinc-900 border border-rose-500/30 text-zinc-100 rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-rose-500 flex items-center gap-2">
            <ShieldAlert className="h-6 w-6" /> 
            Protokol Darurat
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleUnlock} className="space-y-4 pt-2">
          <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-4 text-sm text-rose-200/90 leading-relaxed">
            <p className="font-bold text-rose-400 mb-1">⚠️ PERHATIAN</p>
            Mencairkan dana darurat akan melepaskan perlindungan *Protected Wealth* dan mencampur uang ini ke dalam **Safe-to-Spend** operasional Anda. 
            Apakah Anda yakin ini adalah krisis sungguhan?
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-400">Pilih Alasan Pencairan</label>
            <div className="flex flex-wrap gap-2">
              {presetReasons.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    reason === preset 
                    ? "bg-rose-500 text-white border-rose-500" 
                    : "bg-zinc-950 text-zinc-400 border-white/10 hover:border-rose-500/50"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Atau tulis alasan spesifik lainnya..."
              value={presetReasons.includes(reason) ? "" : reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isPending}
              className="w-full mt-2 bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-rose-500/50 text-sm"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-white/5">
            <label className="text-xs font-semibold text-zinc-400">
              Ketik <strong className="text-rose-400">&quot;{CONFIRMATION_PHRASE}&quot;</strong> untuk mencairkan:
            </label>
            <input
              type="text"
              required
              placeholder={CONFIRMATION_PHRASE}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={isPending}
              className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-rose-500 text-sm font-mono tracking-wider"
            />
          </div>

          {errorMsg && (
            <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex gap-3 justify-end pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsOpen(false)}
              disabled={isPending}
              className="hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending || confirmText !== CONFIRMATION_PHRASE}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 shadow-lg shadow-rose-900/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Cairkan Sekarang
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
