"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, X, MessageCircle } from "lucide-react";
import { api } from "@/lib/api";

interface ChatItem {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const QUICK_PROMPTS = [
  "Tìm trạm sạc gần tôi",
  "Xe máy điện VinFast nào chạy xa nhất?",
  "So sánh VF 5 và VF 6",
  "Tính chi phí sạc xe điện",
];

function renderFormattedText(raw: string) {
  const lines = raw.split(/\r?\n/);
  return lines.map((line, lineIdx) => {
    // Convert leading markdown bullet "* " or "- " into clean "• "
    const bulletNormalized = line.replace(/^\s*[*•-]\s+/, "• ");
    // Split by **bold** segments
    const parts = bulletNormalized.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className="block min-h-[1em]">
        {parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
              <strong key={pIdx} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          // Remove any stray unmatched ** or *
          return <span key={pIdx}>{part.replace(/\*\*/g, "")}</span>;
        })}
      </span>
    );
  });
}

export function ChatbotPopup() {
  const [open, setOpen] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Xin chào! Tôi là Trợ lý ChargeHub. Bạn cần tìm trạm sạc, tủ đổi pin hay tư vấn dòng xe VinFast nào?",
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const idCounterRef = useRef(1);

  useEffect(() => {
    api
      .getChatStatus()
      .then((res) => setHasApiKey(res.hasApiKey))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const nextId = () => {
      idCounterRef.current += 1;
      return idCounterRef.current;
    };

    const userMsg: ChatItem = {
      id: `u-${nextId()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await api.sendChatMessage(trimmed);
      setHasApiKey(res.hasApiKey);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${nextId()}`,
          role: "assistant",
          text: res.reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${nextId()}`,
          role: "assistant",
          text: "Hiện không kết nối được máy chủ trợ lý. Bạn thử lại sau ít giây nhé!",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50">
      {open ? (
        <div className="w-[calc(100vw-2rem)] sm:w-[370px] h-[500px] max-h-[75vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight truncate">
                  Trợ lý ChargeHub AI
                </div>
                <div className="text-[11px] text-emerald-100 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-200 animate-pulse" />
                  {hasApiKey ? "AI Online" : "Chế độ nội bộ (chờ API key)"}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng chatbot"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 dark:bg-slate-950/60"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm shadow-xs"
                  }`}
                >
                  {m.role === "assistant" ? renderFormattedText(m.text) : m.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-400 animate-pulse">
                  Đang trả lời...
                </div>
              </div>
            )}

            {messages.length <= 2 && !sending && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendText(q)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
            }}
            className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về trạm sạc, xe VinFast..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Gửi tin nhắn chatbot"
              className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-500 disabled:opacity-50 shrink-0 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở trợ lý ChargeHub AI"
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-white shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/50 hover:scale-[1.03] transition-all"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-xs font-bold hidden sm:inline">Hỏi AI</span>
        </button>
      )}
    </div>
  );
}
