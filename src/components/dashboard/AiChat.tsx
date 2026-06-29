"use client";

import React, { useRef, useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { BentoCard } from "@/components/shared/BentoCard";
import { MarkdownRenderer } from "@/components/ui/markdown-renderer";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Send,
  Trash2,
  User,
  Bot,
  Loader2,
  Download,
} from "lucide-react";
import { SUGGESTION_PROMPTS } from "@/lib/prompts";
import { useI18n } from "@/components/providers/I18nProvider";

const AVAILABLE_MODELS = [
  { id: "google/gemini-3.5-flash", name: "Gemini 3.5 Flash (Google AI)" },
  { id: "google/gemini-3.5-pro", name: "Gemini 3.5 Pro (Google AI)" },
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "Nemotron-3 Ultra (OpenRouter)" },
  { id: "openrouter/owl-alpha", name: "OWL Alpha (OpenRouter)" },
  { id: "poolside/laguna-m.1:free", name: "Laguna M.1 (OpenRouter)" },
  { id: "nvidia/nemotron-3-super-120b-a12b:free", name: "Nemotron-3 Super (OpenRouter)" },
  { id: "openai/gpt-oss-120b:free", name: "GPT OSS 120B (OpenRouter)" },
  { id: "openai/gpt-oss-20b:free", name: "GPT OSS 20B (OpenRouter)" },
];

export function AiChat() {
  const { t } = useI18n();
  const [selectedModel, setSelectedModel] = useState(AVAILABLE_MODELS[0].id);

  const {
    messages,
    sendMessage,
    status,
    setMessages,
  } = useChat({
    transport: new DefaultChatTransport({ api: `/api/chat?model=${encodeURIComponent(selectedModel)}` }),
    onError: (err) => {
      let errorMsg = err.message;
      try {
        const parsed = JSON.parse(err.message);
        if (parsed.error) errorMsg = parsed.error;
      } catch (e) {
        // ignore
      }
      alert(`Error: ${errorMsg}`);
    }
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

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
        handleSubmit(fakeEvent);
      }
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    sendMessage({ role: "user", parts: [{ type: "text", text }] });
  };

  const handleSuggestionClick = (text: string) => {
    if (isLoading) return;
    sendMessage({ role: "user", parts: [{ type: "text", text }] });
  };

  const clearChat = () => {
    setMessages([]);
  };

  const exportChat = () => {
    if (messages.length === 0) return;
    
    let content = "# Xarela AI Chat Export\n\n";
    messages.forEach((m) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const parts = m.parts as any[];
      const textParts = parts?.filter((p) => p.type === "text" || p.type === "reasoning") || [];
      const textContent = textParts.map((p) => p.text).join("\n");
      
      if (!textContent) return;
      
      const role = m.role === "user" ? "Anda" : "Xarela AI";
      content += `### ${role}\n${textContent}\n\n`;
    });

    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `xarela-chat-${new Date().toISOString().split("T")[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <BentoCard className="flex flex-col h-[600px] xl:h-[calc(100vh-100px)] xl:max-h-[850px] w-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-400" />
          <span className="text-xs uppercase font-bold tracking-widest text-zinc-500">
            {t("dashboard.ai.assistant_title") || "Xarela AI Assistant"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="bg-zinc-950 border border-white/10 text-zinc-300 text-[10px] rounded-lg px-2 py-1 focus:outline-none focus:border-violet-500/40 custom-scrollbar max-w-[140px] md:max-w-[180px]"
          >
            {AVAILABLE_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={exportChat}
              disabled={messages.length === 0}
              className="h-7 text-[10px] text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors rounded-lg flex items-center gap-1.5 disabled:opacity-30"
              title="Export chat to text file"
            >
              <Download className="h-3 w-3" />
              {t("common.export") || "Export"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              disabled={messages.length === 0}
              className="h-7 text-[10px] text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors rounded-lg flex items-center gap-1.5 disabled:opacity-30"
              title="Clear chat history"
            >
              <Trash2 className="h-3 w-3" />
              {t("common.clear") || "Clear"}
            </Button>
          </div>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto py-4 space-y-4 pr-2 custom-scrollbar"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
            <div className="h-16 w-16 bg-violet-500/10 rounded-2xl flex items-center justify-center border border-violet-500/20">
              <Bot className="h-8 w-8 text-violet-400" />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-zinc-200">
                {t("dashboard.ai.ask_title") || "Tanya Xarela AI"}
              </h4>
              <p className="text-[11px] text-zinc-500 max-w-[280px] leading-relaxed">
                {t("dashboard.ai.ask_desc") || "Asisten AI pribadi yang menganalisis keuanganmu secara real-time. Coba tanyakan sesuatu di bawah ini."}
              </p>
            </div>

            {/* Suggestion Chips */}
            <div className="flex flex-wrap justify-center gap-2 max-w-md">
              {SUGGESTION_PROMPTS.dashboard.map((s) => (
                <button
                  key={s.label}
                  onClick={() => handleSuggestionClick(s.prompt)}
                  className="text-[10px] font-medium text-zinc-400 bg-zinc-950/50 hover:bg-zinc-800 border border-white/5 hover:border-white/15 rounded-full px-3 py-1.5 transition-all duration-200 hover:text-zinc-200"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const parts = m.parts as any[];
            const textParts = parts?.filter((p) => p.type === "text" || p.type === "reasoning") || [];
            const textContent = textParts.map((p) => p.text).join("\n");
            const toolParts = parts?.filter((p) => p.type === "dynamic-tool" || String(p.type).startsWith("tool-")) || [];

            if (!textContent && m.role === "assistant" && toolParts.length === 0) return null;

            return (
              <div key={m.id} className="space-y-2">
                {textContent && (
                  <div
                    className={`flex items-start gap-3 ${
                      m.role === "user" ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        m.role === "user"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-indigo-500/10 text-indigo-400"
                      }`}
                    >
                      {m.role === "user" ? (
                        <User className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                    </div>
                    <div
                      className={`text-sm py-2 px-3 rounded-2xl max-w-[85%] ${
                        m.role === "user"
                          ? "bg-zinc-800 text-zinc-100 rounded-tr-sm"
                          : "bg-white/5 border border-white/5 text-zinc-300 rounded-tl-sm w-full"
                      }`}
                    >
                      {m.role === "user" ? (
                        <div className="whitespace-pre-wrap leading-relaxed">{textContent}</div>
                      ) : (
                        <MarkdownRenderer content={textContent} />
                      )}
                    </div>
                  </div>
                )}
                {toolParts.map((toolPart) => (
                <div
                  key={toolPart.toolCallId || Math.random().toString()}
                    className="flex items-start gap-3 flex-row"
                  >
                    <div className="p-2 rounded-xl shrink-0 bg-yellow-500/10 text-yellow-500">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="text-sm py-2 px-3 rounded-2xl bg-zinc-900 border border-yellow-500/20 text-yellow-400/90 rounded-tl-sm flex items-center gap-2">
                      {(toolPart.state === "output-available" || toolPart.state === "result") ? (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>{t("dashboard.ai.tx_success") || "Transaksi berhasil diproses!"}</span>
                        </>
                      ) : toolPart.state === "output-error" ? (
                         <>
                          <span>{t("dashboard.ai.tx_failed") || "Gagal memproses transaksi."}</span>
                        </>
                      ) : (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{t("dashboard.ai.processing") || "Memproses perintah ke database..."}</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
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
                {t("dashboard.ai.analyzing") || "Menganalisis data keuanganmu..."}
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
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("dashboard.ai.placeholder") || "Tanya soal keuanganmu..."}
          disabled={isLoading}
          rows={1}
          className="flex-1 bg-zinc-950 border border-white/10 rounded-xl px-4 py-2.5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/40 text-sm transition-colors resize-none overflow-y-auto"
          style={{ minHeight: "44px", maxHeight: "200px" }}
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
          {t("common.send") || "Kirim"}
        </Button>
      </form>
    </BentoCard>
  );
}
