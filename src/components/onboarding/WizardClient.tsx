"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Loader2, Wallet, FileSpreadsheet, CheckCircle2 } from "lucide-react";
import { createWalletAction } from "@/actions/wallet";
import { completeOnboardingAction } from "@/actions/user";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

export function WizardClient({ userCurrency }: { userCurrency: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const { update } = useSession();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [walletName, setWalletName] = useState("");
  const [initialBalance, setInitialBalance] = useState("");

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!walletName.trim()) {
      setErrorMsg("Wallet name is required.");
      return;
    }

    startTransition(async () => {
      const parsedBalance = parseFloat(initialBalance || "0");
      const res = await createWalletAction({
        name: walletName,
        currency: userCurrency,
        balance: isNaN(parsedBalance) ? 0 : parsedBalance,
        isDefault: true,
        isLiquid: true,
      });

      if (res.success) {
        setStep(2);
      } else {
        setErrorMsg(res.error?.message || "Failed to create wallet.");
      }
    });
  };

  const handleFinishOnboarding = () => {
    startTransition(async () => {
      const res = await completeOnboardingAction();
      if (res.success) {
        await update({ hasCompletedOnboarding: true });
        router.refresh(); // Force server components to refetch
        router.push("/dashboard");
      } else {
        setErrorMsg(res.error?.message || "Failed to finish onboarding.");
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#000000] flex items-center justify-center p-6 text-zinc-100">
      <div className="max-w-md w-full space-y-8">
        
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className={`h-2 flex-1 rounded-full ${step >= 1 ? 'bg-emerald-500' : 'bg-zinc-800'}`} />
          <div className={`h-2 flex-1 rounded-full ${step >= 2 ? 'bg-emerald-500' : 'bg-zinc-800'}`} />
        </div>

        {step === 1 && (
          <div className="bg-zinc-950 border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl" />
            <div className="relative z-10 space-y-2 text-center">
              <div className="mx-auto w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-4">
                <Wallet className="h-6 w-6 text-emerald-500" />
              </div>
              <h1 className="text-2xl font-bold text-white">{t("onboarding.setup_wallet_title") || "Let's set up your first wallet"}</h1>
              <p className="text-zinc-400 text-sm">{t("onboarding.setup_wallet_desc") || "You need a primary wallet to start tracking your wealth and expenses."}</p>
            </div>

            <form onSubmit={handleCreateWallet} className="space-y-4 relative z-10">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{t("onboarding.wallet_name") || "Wallet Name"}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Main Cash, Bank BCA"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                  disabled={isPending}
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{t("onboarding.initial_balance") || "Initial Balance"} ({userCurrency})</label>
                <CurrencyInput
                  min="0"
                  placeholder="0"
                  value={initialBalance}
                  onValueChange={(values) => setInitialBalance(values.value)}
                  disabled={isPending}
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 font-mono transition-colors"
                />
              </div>

              {errorMsg && (
                <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3 text-rose-400 text-sm text-center">
                  {errorMsg}
                </div>
              )}

              <Button
                type="submit"
                disabled={isPending || !walletName}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl py-6 mt-4"
              >
                {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : (t("onboarding.create_wallet") || "Create Wallet")}
              </Button>
            </form>
          </div>
        )}

        {step === 2 && (
          <div className="bg-zinc-950 border border-white/10 rounded-3xl p-8 space-y-6 shadow-2xl relative overflow-hidden">
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl" />
            <div className="relative z-10 space-y-2 text-center">
              <div className="mx-auto w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-4">
                <FileSpreadsheet className="h-6 w-6 text-blue-500" />
              </div>
              <h1 className="text-2xl font-bold text-white">{t("onboarding.import_tx_title") || "Import Your Transactions"}</h1>
              <p className="text-zinc-400 text-sm">
                {t("onboarding.import_tx_desc") || "Tired of manual entry? You can import your bank statements via CSV format seamlessly. Try it out from your dashboard!"}
              </p>
            </div>

            <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-4 flex items-start gap-3 relative z-10">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="text-sm">
                <span className="text-zinc-200 font-semibold block mb-1">{t("onboarding.smart_csv") || "Smart CSV Mapping"}</span>
                <span className="text-zinc-500">{t("onboarding.smart_csv_desc") || "Xarela automatically maps your bank columns to standard formats."}</span>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3 text-rose-400 text-sm text-center relative z-10">
                {errorMsg}
              </div>
            )}

            <Button
              onClick={handleFinishOnboarding}
              disabled={isPending}
              className="w-full bg-white hover:bg-zinc-200 text-black font-bold rounded-xl py-6 mt-4 relative z-10"
            >
              {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : (t("onboarding.go_to_dashboard") || "Go to Dashboard")}
            </Button>
          </div>
        )}

      </div>
    </div>
  );
}
