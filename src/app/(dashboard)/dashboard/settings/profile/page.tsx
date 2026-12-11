import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { BentoCard } from "@/components/shared/BentoCard";
import { ProfileSettingsForm } from "@/components/dashboard/ProfileSettingsForm";
import { Settings, User, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { getCachedUserRecord } from "@/data/dashboard-cache";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/settings/profile");
  }

  const userRecord = await getCachedUserRecord(session.user.id);
  const name = userRecord?.name ?? session.user.name;
  const email = session.user.email;
  const currency = userRecord?.currency ?? session.user.currency;
  const language = userRecord?.language ?? session.user.language;
  const riskProfile = userRecord?.riskProfile ?? session.user.riskProfile;
  const budgetResetDay = userRecord?.budgetResetDay ?? session.user.budgetResetDay ?? 1;
  const locale = (language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  const censorEmail = (em: string | null | undefined) => {
    if (!em) return dict.settings?.not_provided || "Not Provided";
    const [local, domain] = em.split("@");
    if (!domain) return em;
    if (local.length <= 2) return `${local}***@${domain}`;
    return `${local.substring(0, 2)}${"*".repeat(Math.min(local.length - 2, 6))}@${domain}`;
  };

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100 flex items-center gap-3">
            <Settings className="h-8 w-8 text-emerald-500" />
            {dict.settings?.profile_title || "Profile & Preferences"}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {dict.settings?.profile_desc || "Manage your personal information and application preferences."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form */}
        <BentoCard className="lg:col-span-2 p-0 overflow-hidden border-white/5">
          <div className="p-6 border-b border-white/5 bg-zinc-950/50">
            <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
              <User className="h-5 w-5 text-emerald-400" />
              {dict.settings?.general_settings || "General Settings"}
            </h2>
          </div>
          <div className="p-6 md:p-8 bg-zinc-900/30">
            <ProfileSettingsForm 
              initialName={name} 
              initialCurrency={currency} 
              initialLanguage={language}
              initialRiskProfile={riskProfile as "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE" | null}
              initialBudgetResetDay={budgetResetDay ?? 1}
            />
          </div>
        </BentoCard>

        {/* Right Column: Account Info */}
        <BentoCard className="bg-zinc-900 border-white/5 h-fit">
          <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest flex items-center gap-2 mb-6">
            <ShieldCheck className="h-4 w-4 text-blue-400" />
            {dict.settings?.account_details || "Account Details"}
          </h3>
          
          <div className="space-y-6">
            <div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold block mb-1">
                {dict.settings?.email_address || "Email Address"}
              </span>
              <span className="text-sm font-medium text-zinc-200">
                {censorEmail(email)}
              </span>
            </div>
            
            <div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold block mb-1">
                {dict.settings?.account_id || "Account ID"}
              </span>
              <span className="text-xs font-mono text-zinc-400 bg-zinc-950 px-2 py-1 rounded-md border border-white/5">
                {session.user.id}
              </span>
            </div>

            <div className="pt-6 border-t border-white/5">
              <p className="text-xs text-zinc-500 leading-relaxed">
                {dict.settings?.account_note || "Your email and core identifier are securely managed by Xarela Auth. If you need to change your email address, please contact support."}
              </p>
            </div>
          </div>
        </BentoCard>
      </div>
    </div>
  );
}
