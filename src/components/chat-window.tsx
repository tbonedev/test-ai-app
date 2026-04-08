"use client";

import { useState, useRef, useEffect } from "react";
import type { ChatMessage } from "@/lib/types";

interface ChatWindowProps {
  open: boolean;
  onClose: () => void;
  onSend: (query: string) => void;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatWindow({
  open,
  onClose,
  onSend,
  messages,
  loading,
  error,
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [showError, setShowError] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages or loading change
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading]);

  // Reset error visibility when error changes
  useEffect(() => {
    if (error) setShowError(true);
  }, [error]);

  function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSend(trimmed);
    setInput("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex w-[380px] max-h-[500px] flex-col rounded-xl border border-[#333] bg-[#252525]/90 text-[#f0f0f0] shadow-2xl backdrop-blur-sm animate-[chatIn_0.25s_ease-out]"
    >
      <style>{`
        @keyframes chatIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseDot {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>

      {/* ── Error banner ── */}
      {error && showError && (
        <div className="flex items-center justify-between gap-2 rounded-t-xl bg-[#5c2020] px-4 py-2 text-sm text-[#f8a0a0]">
          <span className="truncate">{error}</span>
          <button
            onClick={() => setShowError(false)}
            className="shrink-0 text-[#f8a0a0] hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-[#333] px-4 py-3">
        <span className="text-sm font-semibold tracking-wide">Trip Planner</span>
        <button
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#888] transition-colors hover:bg-[#333] hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* ── Messages ── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin"
        style={{ minHeight: 160 }}
      >
        {messages.map((msg, i) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={`${msg.timestamp}-${i}`}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
                  isUser
                    ? "bg-[#2a4a3a] text-[#d4f5e2]"
                    : "bg-[#333] text-[#e0e0e0]"
                }`}
              >
                {msg.content}
              </div>
              <span className="mt-1 text-[10px] text-[#666]">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          );
        })}

        {/* ── Loading indicator ── */}
        {loading && (
          <div className="flex items-center gap-1 px-1 py-2">
            <span
              className="inline-block h-2 w-2 rounded-full bg-[#2ecc71]"
              style={{ animation: "pulseDot 1.2s infinite ease-in-out" }}
            />
            <span
              className="inline-block h-2 w-2 rounded-full bg-[#2ecc71]"
              style={{ animation: "pulseDot 1.2s 0.2s infinite ease-in-out" }}
            />
            <span
              className="inline-block h-2 w-2 rounded-full bg-[#2ecc71]"
              style={{ animation: "pulseDot 1.2s 0.4s infinite ease-in-out" }}
            />
            <span className="ml-2 text-xs text-[#888]">Planning…</span>
          </div>
        )}
      </div>

      {/* ── Input bar ── */}
      <div className="flex items-center gap-2 border-t border-[#333] px-3 py-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your trip…"
          className="flex-1 rounded-lg border border-[#444] bg-[#1e1e1e] px-3 py-2 text-sm text-[#f0f0f0] placeholder-[#666] outline-none transition-colors focus:border-[#2ecc71]"
        />
        <button
          onClick={handleSend}
          disabled={loading || !input.trim()}
          className="rounded-lg bg-[#2ecc71] px-4 py-2 text-sm font-medium text-[#1a1a1a] transition-colors hover:bg-[#27ae60] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}
