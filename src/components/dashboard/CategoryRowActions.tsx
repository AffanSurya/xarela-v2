"use client";

import React, { useState, useTransition } from "react";
import { MoreHorizontal, Pencil, Trash2, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateCategoryAction, deleteCategoryAction } from "@/actions/category";
import { setCategoryBudgetAction } from "@/actions/category-budget";
import { CurrencyInput } from "@/components/ui/currency-input";

interface CategoryRowActionsProps {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  categoryType: "INCOME" | "EXPENSE";
}

export function CategoryRowActions({ categoryId, categoryName, categoryIcon, categoryType }: CategoryRowActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [newName, setNewName] = useState(categoryName);
  const [newIcon, setNewIcon] = useState(categoryIcon || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetLimit, setBudgetLimit] = useState("");
  const [budgetErrorMsg, setBudgetErrorMsg] = useState<string | null>(null);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setErrorMsg("Name cannot be empty");
      return;
    }
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateCategoryAction({ id: categoryId, name: newName, type: categoryType, icon: newIcon || undefined });
      if (res.success) {
        setIsEditOpen(false);
      } else {
        setErrorMsg(res.error?.message || "Failed to update category");
      }
    });
  };

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete "${categoryName}"? Transactions associated with it will become uncategorized.`)) {
      startTransition(async () => {
        await deleteCategoryAction(categoryId);
      });
    }
  };

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = parseFloat(budgetLimit);
    if (isNaN(limitNum) || limitNum < 0) {
      setBudgetErrorMsg("Invalid budget limit");
      return;
    }
    setBudgetErrorMsg(null);
    startTransition(async () => {
      const res = await setCategoryBudgetAction({ categoryId, budgetLimit: limitNum });
      if (res.success) {
        setIsBudgetOpen(false);
      } else {
        setBudgetErrorMsg(res.error?.message || "Failed to set budget");
      }
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-transparent hover:bg-white/10 text-zinc-400 hover:text-white">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
          </Button>
        } />
        <DropdownMenuContent align="end" className="w-48 bg-zinc-950 border-white/10 text-zinc-300">
          
          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-white/5 focus:text-white"
            onClick={() => {
              setNewName(categoryName);
              setNewIcon(categoryIcon || "");
              setIsEditOpen(true);
            }}
            disabled={isPending}
          >
            <Pencil className="h-4 w-4" />
            Edit Category
          </DropdownMenuItem>

          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-white/5 focus:text-white text-blue-400 focus:text-blue-400"
            onClick={() => {
              setBudgetLimit("");
              setIsBudgetOpen(true);
            }}
            disabled={isPending}
          >
            <Target className="h-4 w-4" />
            Set Budget Limit
          </DropdownMenuItem>

          <DropdownMenuSeparator className="bg-white/10" />
          
          <DropdownMenuItem 
            className="gap-2 cursor-pointer focus:bg-rose-500/20 text-rose-400 focus:text-rose-400"
            onClick={handleDelete}
            disabled={isPending}
          >
            <Trash2 className="h-4 w-4" />
            Delete Category
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); setErrorMsg(null); }}>
        <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-100">Edit Category</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Category Name</label>
              <input
                type="text"
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                disabled={isPending}
              />
            </div>
            
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-400">Emoji / Lucide Icon</label>
                <a href="https://lucide.dev/icons" target="_blank" rel="noreferrer" className="text-[10px] text-blue-400 hover:underline">
                  Browse Icons ↗
                </a>
              </div>
              <input
                type="text"
                placeholder="e.g. 🛒, ShoppingCart"
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50"
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                disabled={isPending}
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                {errorMsg}
              </div>
            )}
            <div className="pt-2 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)} disabled={isPending} className="hover:bg-white/5">Cancel</Button>
              <Button type="submit" disabled={isPending} className="bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl px-6">
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isBudgetOpen} onOpenChange={(open) => { setIsBudgetOpen(open); setBudgetErrorMsg(null); }}>
        <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-zinc-100">Set Budget Limit</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBudgetSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-400">Monthly Limit (Amount)</label>
              <CurrencyInput
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50"
                value={budgetLimit}
                onValueChange={(values) => setBudgetLimit(values.value)}
                disabled={isPending}
                placeholder="e.g. 1500000"
              />
            </div>

            {budgetErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                {budgetErrorMsg}
              </div>
            )}
            <div className="pt-2 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsBudgetOpen(false)} disabled={isPending} className="hover:bg-white/5">Cancel</Button>
              <Button type="submit" disabled={isPending} className="bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl px-6">
                {isPending ? "Saving..." : "Save Limit"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
