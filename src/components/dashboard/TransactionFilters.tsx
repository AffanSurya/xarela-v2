"use client";

import React, { useCallback, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Filter, Loader2 } from "lucide-react";

interface Category {
  id: string;
  name: string;
  type: string;
}

interface TransactionFiltersProps {
  categories: Category[];
}

export function TransactionFilters({ categories }: TransactionFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentCategory = searchParams.get("category") || "all";

  const handleCategoryChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const value = e.target.value;
      const params = new URLSearchParams(searchParams.toString());
      
      if (value === "all") {
        params.delete("category");
      } else {
        params.set("category", value);
      }

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [pathname, router, searchParams]
  );

  return (
    <div className="relative flex items-center">
      <div className="absolute left-3 pointer-events-none text-zinc-400">
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Filter className="h-4 w-4" />
        )}
      </div>
      <select
        value={currentCategory}
        onChange={handleCategoryChange}
        disabled={isPending}
        className="h-9 w-[160px] md:w-[200px] appearance-none bg-zinc-900/50 border border-white/10 text-zinc-300 text-sm rounded-md pl-9 pr-8 py-2 focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/50 transition-colors disabled:opacity-50 cursor-pointer"
      >
        <option value="all">Semua Kategori</option>
        <optgroup label="Pengeluaran">
          {categories
            .filter((c) => c.type === "EXPENSE")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </optgroup>
        <optgroup label="Pemasukan">
          {categories
            .filter((c) => c.type === "INCOME")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </optgroup>
      </select>
      <div className="absolute right-3 pointer-events-none text-zinc-500">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}
