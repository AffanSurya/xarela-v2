"use client";

import React, { useRef, useTransition, useOptimistic } from "react";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import { updateSavingsGoalPriorityAction, deleteSavingsGoalAction } from "@/actions/savings";
import { syncEmergencyFundAction } from "@/actions/emergency-fund";
import { Target, Trash2, GripVertical, CheckCircle2, Link2, AlertTriangle } from "lucide-react";
import { PrivacyMask } from "@/components/shared/PrivacyMask";
import { CreateGoalModal } from "./CreateGoalModal";
import { TopUpGoalModal } from "./TopUpGoalModal";
import { EmergencyUnlockModal } from "./EmergencyUnlockModal";
import { LinkEmergencyWalletModal } from "./LinkEmergencyWalletModal";
import Confetti from "react-confetti";
import { useI18n } from "@/components/providers/I18nProvider";

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: string;
  currentAmount: string;
  priority: number;
  targetDate: Date | null;
  color: string | null;
  linkedWalletId: string | null;
  goalType: "USER" | "SYSTEM";
  createdAt: Date;
}

interface Wallet {
  id: string;
  name: string;
  balance: string | number;
}

interface SavingsGoalsClientProps {
  initialGoals: SavingsGoal[];
  userCurrency: string;
  wallets: Wallet[];
}

export function SavingsGoalsClient({ initialGoals, userCurrency, wallets }: SavingsGoalsClientProps) {
  const { t } = useI18n();
  const [optGoals, setOptGoals] = useOptimistic(
    initialGoals,
    (state, update: { type: "REORDER"; payload: SavingsGoal[] } | { type: "DELETE"; id: string }) => {
      if (update.type === "REORDER") return update.payload;
      if (update.type === "DELETE") return state.filter((g) => g.id !== update.id);
      return state;
    }
  );
  const [isPending, startTransition] = useTransition();

  // Gamification State
  const [celebratedGoals, setCelebratedGoals] = React.useState<Set<string>>(new Set());
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [windowDimensions, setWindowDimensions] = React.useState({ width: 0, height: 0 });

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setWindowDimensions({ width: window.innerWidth, height: window.innerHeight });
      const stored = localStorage.getItem("xarela_celebrated_goals");
      if (stored) {
        setCelebratedGoals(new Set(JSON.parse(stored)));
      }
    }, 0);

    // Sync emergency fund silently in background
    startTransition(() => {
      syncEmergencyFundAction();
    });

    return () => clearTimeout(timer);
  }, []);

  React.useEffect(() => {
    let newCelebrated = false;
    const currentCelebrated = new Set(celebratedGoals);

    optGoals.forEach((goal) => {
      const current = Number(goal.currentAmount);
      const target = Number(goal.targetAmount);
      if (target > 0 && current >= target && !currentCelebrated.has(goal.id)) {
        currentCelebrated.add(goal.id);
        newCelebrated = true;
      }
    });

    if (newCelebrated) {
      const timer = setTimeout(() => {
        setCelebratedGoals(currentCelebrated);
        localStorage.setItem("xarela_celebrated_goals", JSON.stringify(Array.from(currentCelebrated)));
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 8000); // Run confetti for 8 seconds
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [optGoals, celebratedGoals]);

  // Drag and Drop State
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: userCurrency,
      maximumFractionDigits: 0,
    }).format(Number(amount));
  };

  const handleDragStart = (index: number) => {
    dragItem.current = index;
  };

  const handleDragEnter = (index: number) => {
    dragOverItem.current = index;
  };

  const handleDragEnd = () => {
    if (dragItem.current !== null && dragOverItem.current !== null) {
      if (dragItem.current === dragOverItem.current) {
        dragItem.current = null;
        dragOverItem.current = null;
        return;
      }

      const systemGoals = optGoals.filter(g => g.goalType === "SYSTEM");
      const regularGoals = optGoals.filter(g => g.goalType !== "SYSTEM");

      const copyGoals = [...regularGoals];
      const dragGoalContent = copyGoals[dragItem.current];
      
      // Remove from old position
      copyGoals.splice(dragItem.current, 1);
      // Insert into new position
      copyGoals.splice(dragOverItem.current, 0, dragGoalContent);
      
      // Update priorities based on new order (index 0 is highest priority, so priority = index)
      const updatedGoals = copyGoals.map((g, idx) => ({ ...g, priority: idx }));
      
      // Persist to DB
      startTransition(async () => {
        setOptGoals({ type: "REORDER", payload: [...systemGoals, ...updatedGoals] });
        const updates = updatedGoals.map((g) => ({ id: g.id, priority: g.priority }));
        await updateSavingsGoalPriorityAction(updates);
      });
    }

    dragItem.current = null;
    dragOverItem.current = null;
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this goal?")) return;
    startTransition(async () => {
      setOptGoals({ type: "DELETE", id });
      await deleteSavingsGoalAction(id);
    });
  };

  return (
    <>
      {showConfetti && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <Confetti width={windowDimensions.width} height={windowDimensions.height} recycle={false} numberOfPieces={500} />
        </div>
      )}
      <BentoCard className="flex flex-col min-h-[300px] col-span-1 md:col-span-3 lg:col-span-3 relative">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-400" />
            <h3 className="font-bold text-zinc-100">{t("dashboard.wealth.savings_goals") || "Savings Goals"}</h3>
          </div>
          <CreateGoalModal userCurrency={userCurrency} />
        </div>

      <div className="text-xs text-zinc-500 mb-4">
        {t("dashboard.wealth.savings_desc") || "Drag and drop to reorder priorities. Dana ini disisihkan secara virtual."}
      </div>

      {/* Emergency Fund Card */}
      {(() => {
        const ef = optGoals.find(g => g.goalType === "SYSTEM");
        if (!ef) return null;
        const current = Number(ef.currentAmount);
        const target = Number(ef.targetAmount);
        const pct = target > 0 ? Math.min((current / target) * 100, 100) : 0;
        const isSafe = pct >= 100;

        return (
          <div className="mb-4 p-4 border border-rose-500/30 bg-rose-500/10 rounded-xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-rose-400 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> {ef.name}
              </h4>
              <span className="text-xs font-semibold text-rose-300">
                <PrivacyMask value={<>{formatCurrency(current)} / {formatCurrency(target)}</>} />
              </span>
            </div>
            <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-rose-500/20 mb-2">
              <div 
                className="h-full bg-rose-500 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-rose-300/80 mb-2 flex flex-wrap items-center gap-1">
              {isSafe 
                ? "✅ Aman! Dana darurat sudah cukup (6x Pengeluaran Bulanan)." 
                : (
                  <>
                    ⚠️ Belum cukup! Kumpulkan setidaknya <PrivacyMask value={formatCurrency(target)} /> (6x Rata-rata pengeluaran bulanan).
                  </>
                )}
            </p>
            {!ef.linkedWalletId && (
              <p className="text-xs text-amber-400 mb-2 font-medium bg-amber-400/10 p-1.5 rounded border border-amber-400/20">
                💡 Rekomendasi: Tautkan ke satu rekening khusus agar dana tidak tercampur.
              </p>
            )}
            
            <div className="pt-2 border-t border-rose-500/20 flex flex-col gap-2">
              <LinkEmergencyWalletModal goalId={ef.id} wallets={wallets} currentLinkedWalletId={ef.linkedWalletId} />
              {current > 0 && (
                <EmergencyUnlockModal goalId={ef.id} />
              )}
            </div>
          </div>
        );
      })()}

      <div className="space-y-3 pt-2 max-h-[350px] overflow-y-auto pr-2">
        {optGoals.filter(g => g.goalType !== "SYSTEM").length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-6">
            <Target className="h-8 w-8 mb-2 opacity-20" />
            <p className="text-xs">{t("dashboard.wealth.savings_empty") || "No savings goals yet."}</p>
          </div>
        ) : (
          optGoals.filter(g => g.goalType !== "SYSTEM").map((goal, index) => {
            const current = Number(goal.currentAmount);
            const target = Number(goal.targetAmount);
            const progress = target > 0 ? Math.min((current / target) * 100, 100) : 0;
            const isCompleted = progress >= 100;

            return (
              <div
                key={goal.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => e.preventDefault()}
                className="group flex items-center gap-3 p-3 bg-zinc-900/50 hover:bg-zinc-800/80 border border-white/5 rounded-xl transition-colors cursor-grab active:cursor-grabbing"
              >
                <div className="text-zinc-600 hover:text-zinc-300">
                  <GripVertical className="h-4 w-4" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1.5">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-200 truncate">{goal.name}</p>
                      {goal.linkedWalletId && (
                        <span title="Auto-synced with wallet" className="flex items-center">
                          <Link2 className="h-3 w-3 text-zinc-400" />
                        </span>
                      )}
                      {isCompleted && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
                    </div>
                    <span className="text-xs font-medium text-zinc-400">
                      <PrivacyMask value={<>{formatCurrency(current)} / {formatCurrency(target)}</>} />
                    </span>
                  </div>

                  <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!goal.linkedWalletId && (
                    <TopUpGoalModal goalId={goal.id} goalName={goal.name} userCurrency={userCurrency} />
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-rose-500/50 hover:text-rose-500 hover:bg-rose-500/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(goal.id);
                    }}
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </BentoCard>
    </>
  );
}
