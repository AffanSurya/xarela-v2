"use client";

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

interface CalendarHeaderProps {
  view: "day" | "month" | "year";
  onViewChange: (view: "day" | "month" | "year") => void;
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  isPending: boolean;
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export function CalendarHeader({
  view,
  onViewChange,
  year,
  month,
  onPrev,
  onNext,
  onToday,
  isPending,
}: CalendarHeaderProps) {
  let title = "";
  if (view === "day") {
    title = `${MONTH_NAMES[month - 1]} ${year}`;
  } else if (view === "month") {
    title = `Tahun ${year}`;
  } else {
    title = `Ikhtisar Tahunan (${year - 4} - ${year + 1})`;
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
      {/* Title & Navigation Buttons */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-emerald-400">
          <CalendarIcon className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-100">
              {title}
            </h2>
            {isPending && (
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </div>
          <p className="text-xs text-zinc-400">
            {view === "day" && "Rincian arus kas harian per tanggal"}
            {view === "month" && "Perbandingan arus kas 12 bulan"}
            {view === "year" && "Tren multi-tahun finansial Anda"}
          </p>
        </div>
      </div>

      {/* Controls: Prev/Next/Today & View Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center bg-zinc-900 border border-white/10 rounded-xl p-1">
          <button
            onClick={onPrev}
            disabled={isPending}
            className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
            title="Sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={onToday}
            disabled={isPending}
            className="px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
          >
            Hari Ini
          </button>
          <button
            onClick={onNext}
            disabled={isPending}
            className="p-1.5 hover:bg-white/10 text-zinc-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
            title="Berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center bg-zinc-900 border border-white/10 rounded-xl p-1">
          <button
            onClick={() => onViewChange("day")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              view === "day"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Harian
          </button>
          <button
            onClick={() => onViewChange("month")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              view === "month"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Bulanan
          </button>
          <button
            onClick={() => onViewChange("year")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              view === "year"
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Tahunan
          </button>
        </div>
      </div>
    </div>
  );
}
