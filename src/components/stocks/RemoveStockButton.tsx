"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { removeStockAssetAction } from "@/app/(dashboard)/dashboard/stocks/actions";

export function RemoveStockButton({ id }: { id: string }) {
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm("Are you sure you want to remove this stock?")) return;
    
    setLoading(true);
    const res = await removeStockAssetAction(id);
    setLoading(false);
    
    if (!res.success) {
      alert("Failed to remove: " + res.error);
    }
  }

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      onClick={handleRemove}
      disabled={loading}
      className="h-8 w-8 text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 ml-2"
      title="Remove Stock"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </Button>
  );
}
