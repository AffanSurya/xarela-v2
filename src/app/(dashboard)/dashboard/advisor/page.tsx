import { Metadata } from "next";
import ChatInterface from "@/components/advisor/ChatInterface";
import { Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "AI Financial Advisor | Xarela",
  description: "Dapatkan saran keuangan personal dari AI.",
};

export default function AdvisorPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Sparkles className="w-8 h-8 text-emerald-500" />
          AI Financial Advisor
        </h2>
      </div>
      <div className="text-zinc-400 max-w-2xl mb-6">
        Asisten pintar ini membaca ringkasan transaksimu untuk memberikan analisis, rekomendasi anggaran, dan saran keuangan yang dipersonalisasi. Data kamu diproses secara aman dan tidak digunakan untuk melatih model AI publik.
      </div>
      
      <div className="mt-8 max-w-4xl mx-auto">
        <ChatInterface />
      </div>
    </div>
  );
}
