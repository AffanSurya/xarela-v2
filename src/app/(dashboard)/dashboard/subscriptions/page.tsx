import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { subscriptions, wallets as walletsTable } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { BentoCard } from "@/components/shared/BentoCard";
import { Repeat, Calendar, Plus, CreditCard, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateSubscriptionModal } from "@/components/dashboard/CreateSubscriptionModal";
import { SubscriptionRowActions } from "@/components/dashboard/SubscriptionRowActions";
import { formatCurrency } from "@/lib/format";
import { PrivacyMask } from "@/components/shared/PrivacyMask";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/subscriptions");
  }

  const userCurrency = session.user.currency || "IDR";

  // Get user's wallets first to filter subscriptions
  const userWallets = await db
    .select({ id: walletsTable.id, name: walletsTable.name })
    .from(walletsTable)
    .where(eq(walletsTable.userId, session.user.id));

  const walletIds = userWallets.map((w) => w.id);

  let userSubscriptions: { id: string; name: string; amount: string; nextBillingDate: Date; walletName: string | null }[] = [];
  
  if (walletIds.length > 0) {
    userSubscriptions = await db
      .select({
        id: subscriptions.id,
        name: subscriptions.name,
        amount: subscriptions.amount,
        nextBillingDate: subscriptions.nextBillingDate,
        walletName: walletsTable.name,
      })
      .from(subscriptions)
      .leftJoin(walletsTable, eq(subscriptions.walletId, walletsTable.id))
      .where(inArray(subscriptions.walletId, walletIds))
      .orderBy(subscriptions.nextBillingDate);
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
    }).format(date);
  };

  const totalMonthlyCost = userSubscriptions.reduce(
    (sum, sub) => sum + Number(sub.amount),
    0
  );

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            Recurring Subscriptions
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Track automated payments and projected monthly fixed costs.
          </p>
        </div>
        <CreateSubscriptionModal wallets={userWallets} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Summary */}
        <div className="lg:col-span-1 space-y-6">
          <BentoCard className="bg-zinc-950/80 border-rose-900/30">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-rose-500">
                <Repeat className="h-5 w-5" />
                <span className="text-xs uppercase font-bold tracking-widest">
                  Monthly Burn Rate
                </span>
              </div>
              <h2 className="text-4xl font-black tracking-tight text-white mt-2 font-mono">
                <PrivacyMask value={formatCurrency(totalMonthlyCost)} />
              </h2>
              <p className="text-sm text-zinc-400 mt-2 font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-zinc-500" />
                Projected 30-day fixed cost
              </p>
            </div>
          </BentoCard>

          <BentoCard className="bg-zinc-900/40 border-white/5">
            <div className="flex items-center gap-3 mb-4">
              <CreditCard className="h-5 w-5 text-zinc-400" />
              <h3 className="font-bold text-zinc-100">Payment Sources</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Active Subscriptions</span>
                <span className="font-mono text-zinc-100 font-bold">{userSubscriptions.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Total Connected Wallets</span>
                <span className="font-mono text-zinc-100 font-bold">{walletIds.length}</span>
              </div>
            </div>
          </BentoCard>
        </div>

        {/* Right Column: List */}
        <div className="lg:col-span-2">
          <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5 h-full">
            <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
              <Calendar className="h-5 w-5 text-zinc-400" />
              <h2 className="text-lg font-bold text-zinc-100">Upcoming Renewals</h2>
            </div>

            <div className="divide-y divide-white/5 p-2">
              {userSubscriptions.map((sub) => (
                <div key={sub.id} className="p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300 font-bold">
                      {sub.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100">{sub.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-1">
                        <span>Paid from: {sub.walletName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 md:gap-8 ml-14 md:ml-0">
                    <div className="text-left md:text-right">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-0.5">
                        Next Billing
                      </span>
                      <span className="text-sm font-medium text-zinc-300">
                        {formatDate(sub.nextBillingDate)}
                      </span>
                    </div>
                    
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-0.5">
                        Amount
                      </span>
                      <span className="font-mono font-bold text-rose-400">
                        <PrivacyMask value={formatCurrency(sub.amount, userCurrency)} />
                      </span>
                    </div>
                    <SubscriptionRowActions subscriptionId={sub.id} />
                  </div>
                </div>
              ))}

              {userSubscriptions.length === 0 && (
                <div className="p-12 text-center flex flex-col items-center justify-center h-full">
                  <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                    <Repeat className="h-8 w-8 text-zinc-600" />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-300">No Subscriptions Found</h3>
                  <p className="text-sm text-zinc-500 mt-1">
                    You don&apos;t have any active recurring subscriptions to track.
                  </p>
                </div>
              )}
            </div>
          </BentoCard>
        </div>
      </div>
    </div>
  );
}
