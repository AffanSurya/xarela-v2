"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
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
    <html lang="en" className="dark">
      <body className="min-h-screen bg-black text-zinc-100 flex items-center justify-center p-6 antialiased font-sans">
        <div className="max-w-md w-full bg-zinc-950 border border-white/10 rounded-2xl p-8 text-center space-y-6 shadow-2xl">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Terjadi Kesalahan Server
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Sistem mendeteksi kendala pada pemrosesan halaman. Tim teknis telah diberi tahu dan sedang menanganinya.
            </p>
            {error.digest && (
              <p className="text-[11px] font-mono text-zinc-600">
                Kode Masalah: {error.digest}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={() => reset()}
              className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold rounded-xl gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Coba Lagi
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = "/"}
              className="flex-1 border-white/10 text-zinc-300 hover:bg-white/5 rounded-xl"
            >
              Beranda
            </Button>
          </div>
        </div>
      </body>
    </html>
  );
}
