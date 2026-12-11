"use client";

import React, { useState, useTransition } from "react";
import { updateUserPreferencesAction } from "@/actions/user";
import { Button } from "@/components/ui/button";
import { Loader2, Save, User, Globe, DollarSign, AlertCircle, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useI18n } from "@/components/providers/I18nProvider";

interface ProfileSettingsFormProps {
  initialName?: string | null;
  initialCurrency?: string | null;
  initialLanguage?: string | null;
  initialRiskProfile?: "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE" | null;
  initialBudgetResetDay?: number | null;
}

export function ProfileSettingsForm({
  initialName,
  initialCurrency,
  initialLanguage,
  initialRiskProfile,
  initialBudgetResetDay,
}: ProfileSettingsFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState(initialName || "");
  const [currency, setCurrency] = useState(initialCurrency || "IDR");
  const [language, setLanguage] = useState(initialLanguage || "en");
  const [riskProfile, setRiskProfile] = useState<"CONSERVATIVE" | "MODERATE" | "AGGRESSIVE">(initialRiskProfile || "MODERATE");
  const [budgetResetDay, setBudgetResetDay] = useState<number>(initialBudgetResetDay || 1);

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const router = useRouter();
  const { update } = useSession();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await updateUserPreferencesAction({ name, currency, language, riskProfile, budgetResetDay });
      if (res.success) {
        setSuccessMsg(t("settings.save_success") || "Preferences saved successfully!");
        await update({ name, currency, language, riskProfile, budgetResetDay });
        router.refresh();
      } else {
        setErrorMsg(res.error?.message || (t("settings.save_error") || "Failed to update preferences."));
      }
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Name Input */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <User className="h-3 w-3" /> {t("settings.display_name") || "Display Name"}
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isPending}
          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
          placeholder="e.g. John Doe"
        />
      </div>

      {/* Currency Selection */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <DollarSign className="h-3 w-3" /> {t("settings.base_currency") || "Base Currency"}
        </label>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          disabled={isPending}
          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
        >
          <option value="IDR">IDR - Indonesian Rupiah</option>
          <option value="USD">USD - US Dollar</option>
          <option value="EUR">EUR - Euro</option>
          <option value="GBP">GBP - British Pound</option>
        </select>
        <p className="text-[10px] text-zinc-500 font-medium">
          {t("settings.currency_note") || "Note: This will not convert your actual ledger numbers, but will update the display symbol."}
        </p>
      </div>

      {/* Language Selection */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Globe className="h-3 w-3" /> {t("settings.display_language") || "Display Language"}
        </label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          disabled={isPending}
          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
        >
          <option value="en">English (US)</option>
          <option value="id">Bahasa Indonesia</option>
        </select>
      </div>

      {/* Risk Profile Selection */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <AlertCircle className="h-3 w-3" /> Investment Risk Profile
        </label>
        <select
          value={riskProfile}
          onChange={(e) => setRiskProfile(e.target.value as "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE")}
          disabled={isPending}
          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
        >
          <option value="CONSERVATIVE">🛡️ Conservative (Focus on safety, bonds, deposits)</option>
          <option value="MODERATE">⚖️ Moderate (Balanced growth & safety)</option>
          <option value="AGGRESSIVE">🚀 Aggressive (High growth, stocks, crypto)</option>
        </select>
        <p className="text-[10px] text-zinc-500 font-medium">
          Used by Xarela AI to tailor financial advice and investment recommendations to your preference.
        </p>
      </div>

      {/* Budget Reset Day Selection */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <Calendar className="h-3 w-3 text-emerald-400" /> {t("settings.budget_reset_day") || "Budget Reset Day / Payday Cycle"}
        </label>
        <select
          value={budgetResetDay}
          onChange={(e) => setBudgetResetDay(parseInt(e.target.value, 10))}
          disabled={isPending}
          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
        >
          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
            let label = `Tanggal ${day}`;
            if (day === 1) label = `Tanggal 1 (Awal Bulan Kalender - Default)`;
            else if (day === 25 || day === 26 || day === 27 || day === 28) label = `Tanggal ${day} (Gajian)`;
            return (
              <option key={day} value={day}>
                {label}
              </option>
            );
          })}
        </select>
        <p className="text-[10px] text-zinc-500 font-medium leading-relaxed">
          {t("settings.budget_reset_day_desc") || "Select your payday or monthly cycle start day. All monthly spending calculations, budgets, and dashboard charts will automatically reset and calculate from this date every month."}
        </p>
      </div>

      {/* Messages */}
      {errorMsg && (
        <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-xl p-3 flex items-center gap-2 text-emerald-400 text-xs">
          <Save className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Actions */}
      <div className="pt-4 border-t border-white/5 flex justify-end">
        <Button
          type="submit"
          disabled={isPending}
          className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {t("common.save_preferences") || "Save Preferences"}
        </Button>
      </div>
    </form>
  );
}
