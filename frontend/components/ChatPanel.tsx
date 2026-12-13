"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/document";
import { input, submitButton } from "@/lib/ui";

type Props = {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  busy: boolean;
  error: string | null;
};

export default function ChatPanel({ messages, onSend, busy, error }: Props) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  // Block body on purpose: newer browsers return a Promise from scrollIntoView, and React would
  // treat a returned value as the effect's cleanup function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  function send() {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    onSend(trimmed);
    setText("");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((message, i) => (
          <div key={i} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <p
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm whitespace-pre-line ${
                message.role === "user" ? "bg-primary text-white" : "bg-zinc-100 text-zinc-900"
              }`}
            >
              {message.content}
            </p>
          </div>
        ))}
        {busy && <p className="text-sm text-muted">Assistant is typing...</p>}
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="flex gap-2 border-t border-zinc-200 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Type your answer..."
          aria-label="Message"
          maxLength={4000}
          className={`${input} flex-1 resize-none`}
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className={`${submitButton} self-end`}
        >
          Send
        </button>
      </form>
    </div>
  );
}
