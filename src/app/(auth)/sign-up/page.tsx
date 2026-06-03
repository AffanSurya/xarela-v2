"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Mail, Lock, User } from "lucide-react";
import { registerAction } from "@/actions/auth";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await registerAction({ name, email, password });
      
      if (res.success) {
        // Redirect to sign in page after successful registration
        router.push("/sign-in?registered=true");
      } else if (res.error) {
        setErrorMsg(res.error.message);
        if (res.error.fields) {
          setFieldErrors(res.error.fields);
        }
      }
    });
  };

  return (
    <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="space-y-2">
        <h2 className="text-3xl font-black tracking-tight text-white">Create an account</h2>
        <p className="text-sm text-zinc-400 font-medium">
          Start your journey towards automated financial intelligence.
        </p>
      </div>

      <div className="space-y-6">
        <form onSubmit={handleSignUp} className="space-y-4">
          
          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Full Name</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                className={`w-full bg-zinc-900 border rounded-xl pl-11 pr-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 transition-all text-sm font-medium ${
                  fieldErrors.name 
                    ? "border-rose-500/50 focus:border-rose-500/50 focus:ring-rose-500/50" 
                    : "border-white/10 focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
                placeholder="John Doe"
              />
            </div>
            {fieldErrors.name && (
              <p className="text-[10px] font-medium text-rose-400 mt-1">{fieldErrors.name}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isPending}
                className={`w-full bg-zinc-900 border rounded-xl pl-11 pr-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 transition-all text-sm font-medium ${
                  fieldErrors.email 
                    ? "border-rose-500/50 focus:border-rose-500/50 focus:ring-rose-500/50" 
                    : "border-white/10 focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
                placeholder="name@example.com"
              />
            </div>
            {fieldErrors.email && (
              <p className="text-[10px] font-medium text-rose-400 mt-1">{fieldErrors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isPending}
                className={`w-full bg-zinc-900 border rounded-xl pl-11 pr-4 py-3 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 transition-all text-sm font-medium ${
                  fieldErrors.password 
                    ? "border-rose-500/50 focus:border-rose-500/50 focus:ring-rose-500/50" 
                    : "border-white/10 focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
                placeholder="••••••••"
              />
            </div>
            {fieldErrors.password && (
              <p className="text-[10px] font-medium text-rose-400 mt-1">{fieldErrors.password}</p>
            )}
          </div>

          {errorMsg && !Object.keys(fieldErrors).length && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-medium text-center">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-black font-bold px-4 py-3.5 rounded-xl transition-all duration-300 active:scale-[0.98] shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_25px_rgba(16,185,129,0.4)] disabled:opacity-70 disabled:pointer-events-none mt-4"
          >
            {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Create Account"}
            {!isPending && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="text-center text-sm text-zinc-400 font-medium">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-emerald-400 hover:text-emerald-300 transition-colors font-bold">
            Sign in
          </Link>
        </p>

        <p className="text-center text-[10px] text-zinc-600 mt-4 max-w-xs mx-auto leading-relaxed">
          By signing up, you agree to our Terms of Service and Privacy Policy. We securely store your data using industry standards.
        </p>
      </div>
    </div>
  );
}
