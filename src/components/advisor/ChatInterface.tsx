"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import { Send, Bot, User, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ChatInterface() {
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" })
  });
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    sendMessage({ text });
  };

  const generateReport = () => {
    sendMessage({
      text: "Tolong buatkan Laporan Keuangan Bulanan berdasarkan data transaksiku. Ikuti format ini secara ketat:\n\n1. **Ringkasan**: Analisis singkat kondisi pemasukan vs pengeluaran bulan ini.\n2. **Kategori Terbesar**: Sebutkan area pengeluaran terbesarku.\n3. **3 Saran Perbaikan**: Berikan saran praktis dan actionable untuk bulan depan.\n\nAturan Penting:\n- JANGAN pernah mengarang angka atau membuat data fiktif (strict no hallucination).\n- Jika data tidak cukup, katakan 'Data transaksi belum cukup untuk dianalisis'.\n- Gunakan bahasa Indonesia yang santai namun profesional.",
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] max-h-[800px] border border-white/10 rounded-xl bg-zinc-900/50 backdrop-blur-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-zinc-950/50 flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Bot className="w-5 h-5 text-emerald-500" />
            AI Financial Advisor
          </h2>
          <p className="text-sm text-zinc-400">Tanya tentang kondisi keuangan atau minta saran.</p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={generateReport}
          disabled={isLoading}
          className="border-white/10 hover:bg-white/5"
        >
          <FileText className="w-4 h-4 mr-2" />
          Generate Report
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-4">
            <Bot className="w-12 h-12 text-zinc-700" />
            <p>Ketik sesuatu untuk mulai berkonsultasi.</p>
            <div className="flex gap-2 mt-4">
              <Button variant="secondary" size="sm" onClick={() => sendMessage({text: 'Berapa total pengeluaranku bulan ini?'})}>
                Total Pengeluaran?
              </Button>
              <Button variant="secondary" size="sm" onClick={() => sendMessage({text: 'Apa kategori pengeluaran terbesarku?'})}>
                Kategori Terbesar?
              </Button>
            </div>
          </div>
        )}

        {messages.map((m) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const parts = m.parts as any[];
          const textParts = parts?.filter((p) => p.type === "text" || p.type === "reasoning") || [];
          const textContent = textParts.map((p) => p.text).join("\n");
          const toolParts = parts?.filter((p) => p.type === "dynamic-tool" || String(p.type).startsWith("tool-")) || [];

          if (!textContent && m.role === "assistant" && toolParts.length === 0) return null;

          return (
            <div key={m.id} className="flex flex-col gap-3">
              {textContent && (
                <div
                  className={`flex gap-3 ${
                    m.role === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      m.role === "user"
                        ? "bg-emerald-500 text-black"
                        : "bg-zinc-800 border border-white/10 text-emerald-500"
                    }`}
                  >
                    {m.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                  </div>
                  <div
                    className={`max-w-[80%] rounded-2xl p-4 ${
                      m.role === "user"
                        ? "bg-emerald-500 text-zinc-950 rounded-tr-sm"
                        : "bg-zinc-800/80 border border-white/5 text-zinc-200 rounded-tl-sm"
                    }`}
                  >
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {textContent}
                    </div>
                  </div>
                </div>
              )}

              {toolParts.map((toolPart) => (
                <div
                  key={toolPart.toolCallId || Math.random().toString()}
                  className="flex items-start gap-3 flex-row pl-11"
                >
                  <div className="text-sm py-2 px-4 rounded-xl bg-zinc-900 border border-emerald-500/20 text-emerald-400/90 rounded-tl-sm flex items-center gap-2">
                    {(toolPart.state === "output-available" || toolPart.state === "result") ? (
                      <>
                        <Bot className="h-4 w-4" />
                        <span>Transaksi berhasil diproses ke database!</span>
                      </>
                    ) : toolPart.state === "output-error" ? (
                      <>
                        <span>Gagal memproses transaksi.</span>
                      </>
                    ) : (
                      <>
                        <span className="w-3 h-3 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                        <span>Memproses instruksi ke database...</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="bg-zinc-800/80 border border-white/5 text-zinc-400 rounded-2xl rounded-tl-sm p-4">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce"></span>
                <span className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: "0.2s" }}></span>
                <span className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: "0.4s" }}></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-zinc-950/50 border-t border-white/10">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Tanyakan tentang keuanganmu..."
            className="flex-1 bg-zinc-900 border-white/10 focus-visible:ring-emerald-500"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            disabled={isLoading || !input.trim()}
            className="bg-emerald-500 hover:bg-emerald-600 text-black font-semibold"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
