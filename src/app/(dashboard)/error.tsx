"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard caught error:", error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-zinc-950/80 border border-white/10 rounded-2xl p-8 text-center space-y-6 shadow-2xl backdrop-blur-md">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight text-zinc-100">
            Gagal Memuat Data Halaman
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Terjadi kendala saat memuat data finansial untuk tampilan ini. Silakan coba muat ulang atau periksa log server Vercel.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-zinc-500 bg-zinc-900/80 py-1 px-2 rounded border border-white/5 inline-block">
              ID Masalah: {error.digest}
            </p>
          )}
          {error.message && !error.message.includes("Server Components render") && (
            <p className="text-xs text-rose-400 font-mono bg-rose-950/20 p-2 rounded border border-rose-500/20 text-left overflow-auto max-h-24">
              {error.message}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            onClick={() => reset()}
            className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Muat Ulang
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = "/dashboard"}
            className="flex-1 border-white/10 text-zinc-300 hover:bg-white/5 rounded-xl gap-2"
          >
            <LayoutDashboard className="w-4 h-4" />
            Ke Dasbor
          </Button>
        </div>
      </div>
    </div>
  );
}
