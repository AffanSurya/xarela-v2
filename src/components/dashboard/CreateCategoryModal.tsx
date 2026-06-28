"use client";

import React, { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { createCategoryAction } from "@/actions/category";

export function CreateCategoryModal({ children }: { children?: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [icon, setIcon] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Category name is required.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await createCategoryAction({
        name,
        type,
        icon: icon || undefined,
      });

      if (res.success) {
        setIsOpen(false);
        setName("");
        setIcon("");
      } else {
        setErrorMsg(res.error?.message || "Failed to create category.");
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { setIsOpen(open); setErrorMsg(null); }}>
      <DialogTrigger render={
        (children as React.ReactElement) || (
          <Button className="bg-emerald-500 hover:bg-emerald-600 text-black font-bold rounded-xl flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        )
      } />
      
      <DialogContent className="bg-zinc-900 border border-white/10 text-zinc-100 rounded-2xl max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-zinc-100">Add New Category</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Category Type</label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className={`rounded-xl border ${type === "EXPENSE" ? "bg-rose-500/20 border-rose-500/50 text-rose-400 hover:bg-rose-500/30 hover:text-rose-400" : "bg-black border-white/5 text-zinc-400 hover:bg-white/5 hover:text-white"}`}
                onClick={() => setType("EXPENSE")}
              >
                Expense
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`rounded-xl border ${type === "INCOME" ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/30 hover:text-emerald-400" : "bg-black border-white/5 text-zinc-400 hover:bg-white/5 hover:text-white"}`}
                onClick={() => setType("INCOME")}
              >
                Income
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-400">Category Name</label>
            <input
              type="text"
              placeholder="e.g. Groceries, Salary"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isPending}
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-400">Emoji / Lucide Icon (Optional)</label>
              <a href="https://lucide.dev/icons" target="_blank" rel="noreferrer" className="text-[10px] text-blue-400 hover:underline">
                Browse Icons ↗
              </a>
            </div>
            <input
              type="text"
              placeholder="e.g. 🛒, 🍔, ShoppingCart, globe"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              disabled={isPending}
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => setIsOpen(false)}
              disabled={isPending}
              className="hover:bg-white/5 text-zinc-400 hover:text-zinc-100 rounded-xl"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isPending}
              className="bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl px-6 transition-all"
            >
              {isPending ? "Adding..." : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
