"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { removeMutualFundAction } from "@/app/(dashboard)/dashboard/mutual-funds/actions";
import { useI18n } from "@/components/providers/I18nProvider";

export function RemoveMutualFundButton({ id }: { id: string }) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  async function handleRemove() {
    if (!confirm(t("dashboard.wealth.confirm_remove_mf") || "Hapus reksadana ini dari portofolio? Data yang terhapus tidak dapat dikembalikan.")) return;
    
    setLoading(true);
    const res = await removeMutualFundAction(id);
    setLoading(false);
    
    if (!res.success) {
      alert("Failed to remove: " + res.error.message);
    }
  }

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      onClick={handleRemove}
      disabled={loading}
      className="h-8 w-8 text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 ml-2"
      title="Hapus Reksadana"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </Button>
  );
}
