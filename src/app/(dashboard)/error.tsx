"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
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
            Terjadi kendala saat memuat data finansial untuk tampilan ini. Silakan coba muat ulang atau kembali ke dashboard utama.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-zinc-600">
              ID Masalah: {error.digest}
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
            asChild
            variant="outline"
            className="flex-1 border-white/10 text-zinc-300 hover:bg-white/5 rounded-xl gap-2"
          >
            <Link href="/dashboard">
              <LayoutDashboard className="w-4 h-4" />
              Ke Dasbor
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
