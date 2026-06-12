"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { 
  Wallet, 
  TrendingUp, 
  ArrowUpRight, 
  RefreshCw, 
  Layers, 
  Calendar, 
  Zap, 
  ShieldCheck, 
  Cpu,
  ChevronRight,
  Sparkles,
  Globe
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

export default function Home() {
  const { t, locale, setLocale } = useI18n();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then(res => res.json())
      .then(session => {
        if (session && session.user) {
          setIsLoggedIn(true);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="relative min-h-screen bg-black text-zinc-100 font-sans selection:bg-emerald-500/20 selection:text-emerald-400 overflow-x-hidden">
      
      {/* Background Neon Glow Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/5 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-10%] w-[60%] h-[60%] bg-blue-500/5 rounded-full blur-[180px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[25%] w-[50%] h-[50%] bg-violet-500/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Subtle Asset Background Pattern */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: "url('/assets/background-pattern.png')" }}
      />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-black/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-white/10 flex items-center justify-center bg-zinc-950">
              <Image 
                src="/assets/logo.png" 
                alt="Xarela Logo" 
                fill 
                className="object-contain p-1"
                priority
              />
            </div>
            <span className="text-sm font-bold tracking-[0.2em] bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              XARELA
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-zinc-400">
            <a href="#features" className="hover:text-white transition-colors">{t("navigation.features")}</a>
            <a href="#architecture" className="hover:text-white transition-colors">{t("navigation.architecture")}</a>
            <a href="#stack" className="hover:text-white transition-colors">{t("navigation.stack")}</a>
            <a href="#roadmap" className="hover:text-white transition-colors">{t("navigation.roadmap")}</a>
            <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              {t("navigation.free_tier")}
            </span>
          </nav>

          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-white flex items-center gap-1.5 px-2" aria-label="Select Language">
                    <Globe className="h-4 w-4" />
                    <span className="uppercase text-[10px] font-bold">{locale}</span>
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-32 bg-zinc-950 border border-white/10 rounded-xl p-1 shadow-xl z-50 text-zinc-300">
                <DropdownMenuItem
                  onClick={() => setLocale("en")}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer focus:bg-white/5 focus:text-white ${locale === "en" ? "bg-emerald-500/10 text-emerald-400 font-bold" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
                >
                  English
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setLocale("id")}
                  className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors cursor-pointer focus:bg-white/5 focus:text-white ${locale === "id" ? "bg-emerald-500/10 text-emerald-400 font-bold" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
                >
                  Indonesia
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Link href={isLoggedIn ? "/dashboard" : "/api/auth/signin?callbackUrl=/dashboard"}>
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex text-zinc-400 hover:text-white">
                {isLoggedIn ? t("navigation.dashboard") : t("navigation.sign_in")}
              </Button>
            </Link>
            <Link href={isLoggedIn ? "/dashboard" : "/api/auth/signin?callbackUrl=/dashboard"}>
              <Button size="sm" className="bg-white text-black hover:bg-zinc-200 font-semibold px-4 rounded-full flex items-center gap-1">
                {isLoggedIn ? t("navigation.dashboard") : t("navigation.launch_app")} <ArrowUpRight className="size-3.5" />
              </Button>
            </Link>
            
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white/10">
              <Image 
                src="/assets/avatar.png" 
                alt="User Profile" 
                fill 
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pt-16 pb-24 relative">
        
        <section className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-zinc-900/60 backdrop-blur-md mb-6 animate-pulse">
            <Sparkles className="size-3.5 text-emerald-400" />
            <span className="text-xs font-semibold text-zinc-300">{t("home.subtitle")}</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-6 leading-[1.1]">
            {t("home.title_part1")}<br />
            <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-blue-500 bg-clip-text text-transparent">
              {t("home.title_part2")}
            </span>
          </h1>
          <p className="text-base sm:text-lg text-zinc-400 mb-8 leading-relaxed">
            {t("home.description")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/dashboard" className="w-full sm:w-auto flex">
              <Button size="lg" className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-6 rounded-full flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                {t("home.start_tracking")} <ChevronRight className="size-4" />
              </Button>
            </Link>
            <a href="#stack" className="w-full sm:w-auto flex">
              <Button size="lg" variant="outline" className="w-full text-zinc-300 border-white/10 hover:bg-white/5 font-semibold px-8 py-6 rounded-full">
                {t("home.view_architecture")}
              </Button>
            </a>
          </div>
        </section>

        {/* Bento Grid */}
        <section id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[220px] mb-24">
          
          {/* Card 1: Multi-Wallet (2 cols wide on desktop) */}
          <div className="md:col-span-2 md:row-span-2 rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm p-8 flex flex-col justify-between group hover:border-white/20 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[80px] group-hover:bg-emerald-500/10 transition-all" />
            
            <div>
              <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold tracking-wider mb-2">
                <Wallet className="size-4 text-emerald-400" /> MULTI-WALLET ENGINE
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Simulated Net Worth Overview</h3>
              <p className="text-zinc-400 text-sm max-w-md">Consolidate Cash, BCA Bank accounts, and Crypto Wallets into a single real-time ledger.</p>
            </div>

            {/* Wallet Visual Ledger */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              
              <div className="rounded-xl bg-black/60 border border-white/5 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] text-zinc-500 font-bold">CASH BALANCE</div>
                  <div className="text-lg font-mono font-bold text-zinc-200 mt-1">Rp 4,250,000</div>
                </div>
                <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-2">
                  <TrendingUp className="size-3" /> Safe Limit
                </div>
              </div>

              <div className="rounded-xl bg-black/60 border border-white/5 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] text-zinc-500 font-bold">BCA ACCOUNT</div>
                  <div className="text-lg font-mono font-bold text-zinc-200 mt-1">Rp 28,400,000</div>
                </div>
                <div className="text-[10px] text-zinc-400 font-semibold flex items-center gap-1 mt-2">
                  14 transactions reconciled
                </div>
              </div>

              <div className="rounded-xl bg-black/60 border border-white/5 p-4 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] text-zinc-500 font-bold">CRYPTO LEDGER</div>
                  <div className="text-lg font-mono font-bold text-zinc-200 mt-1">Rp 9,820,000</div>
                </div>
                <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-2">
                  <TrendingUp className="size-3" /> +14.2% MoM
                </div>
              </div>

            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500 mt-4 border-t border-white/5 pt-4">
              <span>*Highly volatile financial components loaded via custom dynamic handlers.</span>
              <span className="text-emerald-400 font-medium">Revalidated instantly</span>
            </div>
          </div>

          {/* Card 2: Caching (1 col) */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm p-6 flex flex-col justify-between group hover:border-white/20 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-blue-500/5 rounded-full blur-[60px]" />
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <Zap className="size-5" />
              </div>
              <span className="text-[10px] font-bold text-blue-400 tracking-wider bg-blue-500/10 px-2 py-0.5 rounded-full">REAL-TIME</span>
            </div>
            <div>
              <h4 className="text-lg font-bold text-white mb-1">Caching Disabled</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Utilizes strict <code className="text-zinc-300 font-mono text-[10px] bg-black px-1 py-0.5 rounded border border-white/5">force-dynamic</code> render directives for instantaneous wallet adjustments.
              </p>
            </div>
          </div>

          {/* Card 3: Free-Tier Architecture (1 col) */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm p-6 flex flex-col justify-between group hover:border-white/20 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-purple-500/5 rounded-full blur-[60px]" />
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
                <Layers className="size-5" />
              </div>
              <span className="text-[10px] font-bold text-purple-400 tracking-wider bg-purple-500/10 px-2 py-0.5 rounded-full">FREE PLAN</span>
            </div>
            <div>
              <h4 className="text-lg font-bold text-white mb-1">100% Free Ecosystem</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Architected entirely on free serverless platforms (Vercel, Supabase/Neon DB, Inngest, Sentry). Zero subscription fees.
              </p>
            </div>
          </div>

          {/* Card 4: Automated Reconciliation (1 col) */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm p-6 flex flex-col justify-between group hover:border-white/20 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-emerald-500/5 rounded-full blur-[60px]" />
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <RefreshCw className="size-5" />
              </div>
              <span className="text-[10px] font-bold text-emerald-400 tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded-full">AUTO MATCH</span>
            </div>
            <div>
              <h4 className="text-lg font-bold text-white mb-1">Reconciliation</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Clever bank parser matches structural expenses instantly using Zod transaction validations.
              </p>
            </div>
          </div>

          {/* Card 5: Subscription Tracking (2 cols wide on desktop) */}
          <div className="md:col-span-2 rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm p-8 flex flex-col justify-between group hover:border-white/20 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[30%] h-[60%] bg-violet-500/5 rounded-full blur-[80px]" />
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold tracking-wider mb-2">
                  <Calendar className="size-4 text-violet-400" /> ACTIVE SUBSCRIPTIONS
                </div>
                <h3 className="text-xl font-bold text-white mb-1">Smart Recurring Bills</h3>
              </div>
              
              <div className="text-left sm:text-right">
                <div className="text-[10px] text-zinc-500 font-bold">TOTAL MONTHLY OUTFLOW</div>
                <div className="text-lg font-mono font-bold text-rose-500 mt-0.5">Rp 239,000</div>
              </div>
            </div>

            {/* Subscriptions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
              
              <div className="rounded-xl bg-black/60 border border-white/5 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-zinc-300">Spotify Premium</div>
                  <div className="text-[10px] text-zinc-500">Auto-Debit (GoPay)</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-zinc-200">Rp 54,000</div>
                  <div className="text-[9px] text-rose-400">June 03</div>
                </div>
              </div>

              <div className="rounded-xl bg-black/60 border border-white/5 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-zinc-300">Netflix Ultra 4K</div>
                  <div className="text-[10px] text-zinc-500">Card-Debit (BCA)</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-zinc-200">Rp 186,000</div>
                  <div className="text-[9px] text-rose-400">June 12</div>
                </div>
              </div>

              <div className="rounded-xl bg-black/60 border border-white/5 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-zinc-300">Vercel Pro (Hobby)</div>
                  <div className="text-[10px] text-zinc-500">Free Subscription</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-emerald-400">$ 0.00</div>
                  <div className="text-[9px] text-emerald-400">Lifetime</div>
                </div>
              </div>

            </div>
          </div>

        </section>

        {/* Tech Stack Showcase */}
        <section id="stack" className="py-12 border-t border-white/5 mb-16">
          <div className="text-center mb-12">
            <h2 className="text-sm font-bold text-zinc-500 uppercase tracking-[0.25em] mb-3">TECHNOLOGY COMPASS</h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">Powering Xarela V2</h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="rounded-xl border border-white/5 bg-zinc-900/20 p-6 text-center hover:border-white/10 transition-colors">
              <div className="mx-auto w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-white mb-4">
                <Cpu className="size-5" />
              </div>
              <h4 className="font-bold text-zinc-200 text-sm mb-1">Next.js 15</h4>
              <p className="text-xs text-zinc-500">App Router, React Server Components</p>
            </div>

            <div className="rounded-xl border border-white/5 bg-zinc-900/20 p-6 text-center hover:border-white/10 transition-colors">
              <div className="mx-auto w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-emerald-400 mb-4">
                <ShieldCheck className="size-5" />
              </div>
              <h4 className="font-bold text-zinc-200 text-sm mb-1">Drizzle ORM</h4>
              <p className="text-xs text-zinc-500">100% Type-Safe SQL queries</p>
            </div>

            <div className="rounded-xl border border-white/5 bg-zinc-900/20 p-6 text-center hover:border-white/10 transition-colors">
              <div className="mx-auto w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-blue-400 mb-4">
                <Zap className="size-5" />
              </div>
              <h4 className="font-bold text-zinc-200 text-sm mb-1">Bun Runtime</h4>
              <p className="text-xs text-zinc-500">Ultra-fast compilation and build cycles</p>
            </div>

            <div className="rounded-xl border border-white/5 bg-zinc-900/20 p-6 text-center hover:border-white/10 transition-colors">
              <div className="mx-auto w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-violet-400 mb-4">
                <RefreshCw className="size-5" />
              </div>
              <h4 className="font-bold text-zinc-200 text-sm mb-1">Inngest Jobs</h4>
              <p className="text-xs text-zinc-500">Serverless background schedules</p>
            </div>

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-zinc-950/80 py-12 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-zinc-400">XARELA v2.0</span>
            <span className="text-zinc-600">|</span>
            <span>Type-Safe Personal Wealth Engine</span>
          </div>
          <div>
            Built with 🖤 using <span className="text-zinc-300">Next.js 15</span>, <span className="text-zinc-300">Tailwind 4</span>, & <span className="text-zinc-300">shadcn/ui</span>
          </div>
          <div>
            &copy; {new Date().getFullYear()} Xarela. All rights reserved.
          </div>
        </div>
      </footer>

    </div>
  );
}
