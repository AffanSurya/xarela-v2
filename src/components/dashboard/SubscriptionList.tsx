"use client";

import React, { useState, useTransition } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  createSubscriptionAction,
  deleteSubscriptionAction,
  SubscriptionWithWallet,
} from "@/actions/subscription";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { Calendar, Plus, Trash2, AlertCircle, Loader2 } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { useI18n } from "@/components/providers/I18nProvider";

interface Wallet {
  id: string;
  userId: string;
  name: string;
  balance: string;
  isDefault: boolean;
  createdAt: Date;
}

interface SubscriptionListProps {
  initialSubscriptions: SubscriptionWithWallet[];
  wallets: Wallet[];
  userCurrency?: string;
}

export function SubscriptionList({
  initialSubscriptions,
  wallets,
  userCurrency = "IDR",
}: SubscriptionListProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [walletIdInput, setWalletIdInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [frequencyInput, setFrequencyInput] = useState<"DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY">("MONTHLY");
  const [obligationTypeInput, setObligationTypeInput] = useState<"DISCRETIONARY" | "MANDATORY" | "TAX">("DISCRETIONARY");
  const [dateInput, setDateInput] = useState("");

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const calculateMonthlyBleed = (subs: SubscriptionWithWallet[]) => {
    return subs.reduce((total, sub) => {
      const amount = Number(sub.amount);
      switch (sub.frequency) {
        case "DAILY":
          return total + amount * 30;
        case "WEEKLY":
          return total + amount * 4.33;
        case "MONTHLY":
          return total + amount;
        case "YEARLY":
          return total + amount / 12;
        default:
          return total + amount;
      }
    }, 0);
  };

  const monthlyBleed = calculateMonthlyBleed(initialSubscriptions);

  const handleCreateSubscription = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nameInput.trim()) {
      setErrorMsg("Subscription name is required.");
      return;
    }
    if (!walletIdInput) {
      setErrorMsg("Please select a paying wallet.");
      return;
    }
    const parsedAmount = parseFloat(amountInput);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Billing amount must be a positive number.");
      return;
    }
    if (!dateInput) {
      setErrorMsg("Please select the next billing date.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await createSubscriptionAction({
        name: nameInput,
        walletId: walletIdInput,
        amount: parsedAmount,
        frequency: frequencyInput,
        nextBillingDate: new Date(dateInput),
        obligationType: obligationTypeInput,
      });

      if (res.success) {
        setIsOpen(false);
        setNameInput("");
        setWalletIdInput("");
        setAmountInput("");
        setFrequencyInput("MONTHLY");
        setDateInput("");
        setObligationTypeInput("DISCRETIONARY");
      } else {
        setErrorMsg(res.error?.message || "Failed to create subscription.");
      }
    });
  };

  const handleDeleteSubscription = (id: string) => {
    if (!confirm("Are you sure you want to cancel this subscription monitor?")) {
      return;
    }
    startTransition(async () => {
      const res = await deleteSubscriptionAction(id);
      if (!res.success) {
        alert(res.error?.message || "Failed to delete subscription.");
      }
    });
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(date));
  };

  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[350px] flex flex-col justify-between">
      <div className="space-y-4 flex-1">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            {initialSubscriptions.length > 0 ? (
              <>
                <Calendar className="h-4 w-4 text-rose-500" />
                <span className="text-xs uppercase font-bold tracking-widest text-rose-500 animate-pulse">
                  {t("dashboard.subscriptions.bleeding") || "Bleeding:"} <PrivacyMask value={formatCurrency(monthlyBleed, userCurrency)} />/mo
                </span>
              </>
            ) : (
              <>
                <Calendar className="h-4 w-4 text-blue-400" />
                <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
                  {t("dashboard.subscriptions.title") || "Subscriptions due"}
                </span>
              </>
            )}
          </div>

          <Dialog
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              setErrorMsg(null);
            }}
          >
            <DialogTrigger
              render={
                <button
                  className="p-1 rounded-md hover:bg-white/5 border border-transparent hover:border-white/10 text-zinc-400 hover:text-zinc-200 transition-all"
                  title="Add subscription"
                />
              }
            >
              <Plus className="h-4 w-4" />
            </DialogTrigger>

            <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-md">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-zinc-100">
                  {t("common.add")} {t("navigation.subscriptions")}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleCreateSubscription} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">
                    Service / Product Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Netflix, Spotify, Vercel Pro"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-400">
                    Paying Wallet
                  </label>
                  <select
                    required
                    value={walletIdInput}
                    onChange={(e) => setWalletIdInput(e.target.value)}
                    disabled={isPending}
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm"
                  >
                    <option value="" className="bg-zinc-900">
                      Select a wallet...
                    </option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id} className="bg-zinc-900">
                        {w.name} ({formatCurrency(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">
                      Billing Amount (IDR)
                    </label>
                    <CurrencyInput
                      required
                      min="1"
                      placeholder="e.g. 150000"
                      value={amountInput}
                      onValueChange={(values) => setAmountInput(values.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">
                      Frequency
                    </label>
                    <select
                      required
                      value={frequencyInput}
                      onChange={(e) => setFrequencyInput(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY')}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm"
                    >
                      <option value="DAILY" className="bg-zinc-900">Daily</option>
                      <option value="WEEKLY" className="bg-zinc-900">Weekly</option>
                      <option value="MONTHLY" className="bg-zinc-900">Monthly</option>
                      <option value="YEARLY" className="bg-zinc-900">Yearly</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-400">
                      Next Billing Date
                    </label>
                    <input
                      type="date"
                      required
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      disabled={isPending}
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/50 text-sm font-sans"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 flex items-center gap-2 text-rose-400 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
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
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl text-sm flex items-center gap-1.5"
                  >
                    {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t("dashboard.quick_actions.add_subscription") || "Add Subscription"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Subscription list */}
        {initialSubscriptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
            <div className="p-3 bg-zinc-950 rounded-2xl border border-white/5 text-zinc-600">
              <Calendar className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-zinc-300">{t("dashboard.subscriptions.empty_title") || "Stop bleeding money on unused subs."}</h4>
              <p className="text-[10px] text-zinc-500 max-w-[220px] leading-relaxed">
                {t("dashboard.subscriptions.empty_desc") || "Track Netflix, Spotify, or other recurring bills to identify where you're wasting cash."}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
            {initialSubscriptions.map((sub) => (
              <div
                key={sub.id}
                className="group p-3 rounded-xl bg-zinc-950/30 border border-white/5 hover:border-white/10 flex flex-col gap-1.5 transition-all duration-200"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-200 truncate max-w-[120px] flex items-center gap-1.5">
                    {sub.obligationType === 'MANDATORY' && <span className="h-2 w-2 rounded-full bg-rose-500" title="Mandatory" />}
                    {sub.obligationType === 'TAX' && <span className="h-2 w-2 rounded-full bg-yellow-500" title="Tax" />}
                    {sub.obligationType === 'DISCRETIONARY' && <span className="h-2 w-2 rounded-full bg-emerald-500" title="Discretionary" />}
                    {sub.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-zinc-300 font-mono">
                      <PrivacyMask value={formatCurrency(sub.amount, userCurrency)} /> <span className="text-zinc-500 text-[8px] font-sans font-normal uppercase">/{sub.frequency}</span>
                    </span>
                    <button
                      onClick={() => handleDeleteSubscription(sub.id)}
                      disabled={isPending}
                      className="p-1 rounded-md text-zinc-600 hover:text-rose-400 hover:bg-white/5 opacity-0 group-hover:opacity-100 transition-all duration-150"
                      title="Delete sub monitor"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[9px] text-zinc-500">
                  <span>Wallet: <strong className="text-zinc-400">{sub.walletName}</strong></span>
                  <span className="text-zinc-500 font-medium">
                    Due: {formatDate(sub.nextBillingDate)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5 mt-4 flex items-center justify-between text-[10px] text-zinc-500">
        <span>{t("dashboard.subscriptions.recurring") || "Recurring Ledger Payments"}</span>
        <span className="text-emerald-500 font-semibold">{t("dashboard.subscriptions.active") || "Active monitor"}</span>
      </div>
    </BentoCard>
  );
}
