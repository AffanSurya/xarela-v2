import Image from "next/image";
import Link from "next/link";
import React from "react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col md:flex-row">
      {/* Left side: Branding & Visuals */}
      <div className="hidden md:flex flex-col justify-between w-1/2 p-12 relative overflow-hidden bg-zinc-950 border-r border-white/10">
        {/* Abstract Glow Background */}
        <div className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] bg-emerald-500/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="z-10 flex flex-col items-start gap-4">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/assets/logo.png"
              alt="Xarela"
              width={48}
              height={48}
              className="w-auto h-12 object-contain"
            />
            <span className="font-black tracking-tight text-3xl bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              Xarela
            </span>
          </Link>
        </div>

        <div className="z-10 space-y-6">
          <h1 className="text-5xl font-black tracking-tight text-white leading-[1.1]">
            Advanced <br />
            Personal Wealth <br />
            <span className="text-emerald-400">Engine.</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-md font-medium leading-relaxed">
            Automate your financial tracking, analyze your cash flow, and achieve your wealth goals with intelligent insights.
          </p>
        </div>

        <div className="z-10 text-sm text-zinc-600 font-medium tracking-wide">
          &copy; {new Date().getFullYear()} Xarela Financial Intelligence.
        </div>
      </div>

      {/* Right side: Auth Form Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 md:p-16 lg:p-24 relative overflow-hidden">
        {/* Mobile Logo Only (Hidden on Desktop) */}
        <div className="md:hidden flex flex-col items-center mb-8 z-10">
          <Link href="/" className="flex items-center gap-3 mb-2">
            <Image
              src="/assets/logo.png"
              alt="Xarela"
              width={40}
              height={40}
              className="w-auto h-10 object-contain"
            />
            <span className="font-black tracking-tight text-2xl bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              Xarela
            </span>
          </Link>
          <span className="text-[10px] text-emerald-400 tracking-widest uppercase font-bold">
            Wealth Engine
          </span>
        </div>

        <div className="w-full max-w-md z-10 relative">
          {children}
        </div>
      </div>
    </div>
  );
}
