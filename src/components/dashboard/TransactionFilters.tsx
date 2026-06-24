"use client";

import React, { useCallback, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Filter, Loader2, ChevronDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
  
  const currentCategoryName = currentCategory === "all" 
    ? "All Categories" 
    : categories.find(c => c.id === currentCategory)?.name || "Unknown Category";

  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");
  const incomeCategories = categories.filter((c) => c.type === "INCOME");

  const handleCategoryChange = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      
      if (value === "all") {
        params.delete("category");
      } else {
        params.set("category", value);
      }

      startTransition(() => {
        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname);
      });
    },
    [pathname, router, searchParams]
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger 
        disabled={isPending}
        className="relative flex items-center h-9 appearance-none bg-zinc-900/50 border border-white/10 text-zinc-300 text-sm rounded-md px-3 hover:bg-zinc-800/80 focus:outline-none focus:ring-1 focus:ring-violet-500/50 focus:border-violet-500/50 transition-colors disabled:opacity-50 cursor-pointer w-[160px] md:w-[200px]"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin text-zinc-400" />
        ) : (
          <Filter className="h-4 w-4 mr-2 text-zinc-400" />
        )}
        <span className="flex-1 text-left truncate">{currentCategoryName}</span>
        <ChevronDown className="h-4 w-4 ml-2 text-zinc-500" />
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-[200px] max-h-[300px] overflow-y-auto bg-zinc-950 border-white/10 text-zinc-300" align="end">
        <DropdownMenuItem 
          onClick={() => handleCategoryChange("all")}
          className="flex items-center justify-between cursor-pointer focus:bg-zinc-800/50 focus:text-zinc-100"
        >
          <span>All Categories</span>
          {currentCategory === "all" && <Check className="h-4 w-4 text-violet-500" />}
        </DropdownMenuItem>
        
        {expenseCategories.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-semibold text-zinc-500">Expense</DropdownMenuLabel>
              {expenseCategories.map((c) => (
                <DropdownMenuItem 
                  key={c.id} 
                  onClick={() => handleCategoryChange(c.id)}
                  className="flex items-center justify-between cursor-pointer focus:bg-zinc-800/50 focus:text-zinc-100 pl-6"
                >
                  <span className="truncate">{c.name}</span>
                  {currentCategory === c.id && <Check className="h-4 w-4 text-rose-500" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}

        {incomeCategories.length > 0 && (
          <>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-semibold text-zinc-500">Income</DropdownMenuLabel>
              {incomeCategories.map((c) => (
                <DropdownMenuItem 
                  key={c.id} 
                  onClick={() => handleCategoryChange(c.id)}
                  className="flex items-center justify-between cursor-pointer focus:bg-zinc-800/50 focus:text-zinc-100 pl-6"
                >
                  <span className="truncate">{c.name}</span>
                  {currentCategory === c.id && <Check className="h-4 w-4 text-emerald-500" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
