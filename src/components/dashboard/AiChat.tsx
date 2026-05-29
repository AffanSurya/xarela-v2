"use client";

import React, { useRef, useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { BentoCard } from "@/components/shared/BentoCard";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Send,
  Trash2,
  User,
  Bot,
  Loader2,
} from "lucide-react";

const SUGGESTIONS = [
  "Apakah pengeluaran saya bulan ini wajar?",
  "Berikan tips menabung berdasarkan pola saya",
  "Ringkasan keuangan bulan ini",
  "Kategori mana yang paling boros?",
];

export function AiChat() {
  const {
    messages,
    sendMessage,
    status,
    setMessages,
  } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "submitted" || status === "streaming";

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    sendMessage({ text });
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
  };

  // Extract text content from message parts
  const getMessageText = (parts: typeof messages[number]["parts"]): string => {
    return parts
      .filter((p) => p.type === "text")
      .map((p) => ("text" in p ? p.text : ""))
      .join("");
  };

  return (
    <BentoCard className="lg:col-span-4 md:col-span-3 flex flex-col min-h-[420px] max-h-[520px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Sparkles className="h-4 w-4 text-violet-400" />
            <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 bg-emerald-400 rounded-full animate-pulse" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            Xarela AI Assistant
          </span>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-zinc-300 transition-all border border-transparent hover:border-white/10"
            title="Clear conversation"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Message Container */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-4 py-4 pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-5">
            <div className="p-4 bg-violet-500/10 rounded-2xl border border-violet-500/20">
              <Bot className="h-8 w-8 text-violet-400" />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-zinc-200">
                Tanya Xarela AI
              </h4>
              <p className="text-[11px] text-zinc-500 max-w-[280px] leading-relaxed">
                Asisten AI pribadi yang menganalisis keuanganmu secara real-time.
                Coba tanyakan sesuatu di bawah ini.
              </p>
            </div>

            {/* Suggestion Chips */}
            <div className="flex flex-wrap justify-center gap-2 max-w-md">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSuggestionClick(s)}
                  className="text-[10px] font-medium text-zinc-400 bg-zinc-950/50 hover:bg-zinc-800 border border-white/5 hover:border-white/15 rounded-full px-3 py-1.5 transition-all duration-200 hover:text-zinc-200"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const text = getMessageText(msg.parts);
            if (!text && msg.role === "assistant" && status === "submitted") {
              return null; // Skip empty assistant message while waiting
            }
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="shrink-0 mt-0.5">
                    <div className="h-6 w-6 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
                      <Bot className="h-3.5 w-3.5 text-violet-400" />
                    </div>
                  </div>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed ${
                    msg.role === "user"
                      ? "bg-blue-500/10 border border-blue-500/20 text-zinc-200"
                      : "bg-emerald-500/5 border border-emerald-500/10 text-zinc-300"
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">
                    {text}
                  </div>
                </div>

                {msg.role === "user" && (
                  <div className="shrink-0 mt-0.5">
                    <div className="h-6 w-6 rounded-lg bg-blue-500/15 border border-blue-500/20 flex items-center justify-center">
                      <User className="h-3.5 w-3.5 text-blue-400" />
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {status === "submitted" && (
          <div className="flex gap-2.5 justify-start">
            <div className="shrink-0 mt-0.5">
              <div className="h-6 w-6 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
                <Bot className="h-3.5 w-3.5 text-violet-400" />
              </div>
            </div>
            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl px-4 py-2.5 flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 text-emerald-400 animate-spin" />
              <span className="text-[11px] text-zinc-500">
                Menganalisis data keuanganmu...
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 flex items-center gap-2 pt-4 border-t border-white/5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanya soal keuanganmu..."
          disabled={isLoading}
          className="flex-1 bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/40 text-sm transition-colors"
        />
        <Button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-violet-500 hover:bg-violet-600 text-white font-semibold rounded-xl px-4 py-2.5 flex items-center gap-1.5 transition-all duration-200 shadow-[0_0_12px_rgba(139,92,246,0.25)] hover:shadow-[0_0_18px_rgba(139,92,246,0.4)] disabled:opacity-40 disabled:shadow-none"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </BentoCard>
  );
}
