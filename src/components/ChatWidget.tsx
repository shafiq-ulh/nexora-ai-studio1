'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { chatGreeting, chatSuggestions } from '@/config/chatbotKnowledge';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const initialMessages: ChatMessage[] = [{ role: 'assistant', content: chatGreeting }];

export const ChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, open]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || loading) return;

      const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
      setMessages(nextMessages);
      setInput('');
      setLoading(true);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: nextMessages }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        const reply =
          response.ok && data.reply
            ? data.reply
            : data.error ||
              'Sorry, I could not reply just now. Please try again or reach us on WhatsApp.';

        setMessages([...nextMessages, { role: 'assistant', content: reply }]);
      } catch {
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content:
              'I could not connect right now. Please check your connection and try again, or reach us on WhatsApp.',
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages],
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const showSuggestions = messages.length === 1 && !loading;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            role="dialog"
            aria-label="Sylva Intelligence chat assistant"
            className="fixed z-[60] bottom-8 left-4 right-4 sm:left-auto sm:right-8 sm:w-[380px] h-[68vh] max-h-[560px] flex flex-col overflow-hidden rounded-2xl bg-card border border-white/10 shadow-2xl"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-panel/80">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold">
                <Bot size={20} />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-panel bg-emerald-400" />
              </span>
              <div className="flex-1 leading-tight">
                <p className="text-sm font-medium text-cream">Sylva Assistant</p>
                <p className="text-xs text-muted">AI · Typically replies instantly</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-full p-2 text-muted transition-colors hover:bg-white/5 hover:text-cream"
              >
                <X size={18} />
              </button>
            </div>

            <div
              role="log"
              aria-live="polite"
              className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
            >
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-relaxed ${
                      message.role === 'user'
                        ? 'rounded-2xl rounded-br-sm bg-gold text-ink'
                        : 'rounded-2xl rounded-bl-sm border border-white/10 bg-panel text-cream'
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/10 bg-panel px-4 py-3">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold"
                        style={{ animationDelay: `${dot * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 px-4 pb-3">
                {chatSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    className="rounded-full border border-gold/40 px-3 py-1.5 text-xs text-gold transition-colors hover:bg-gold/10"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="border-t border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-ink/60 px-3 py-1.5">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask about services, pricing, timelines…"
                  aria-label="Message"
                  className="flex-1 bg-transparent py-2 text-sm text-cream placeholder:text-muted/70 outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || input.trim().length === 0}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={16} />
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] text-muted/70">
                Powered by Sylva Intelligence
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {!open && (
        <motion.button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open chat assistant"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          className="group fixed bottom-28 right-8 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink shadow-2xl"
        >
          <MessageCircle size={24} />
          <span className="pointer-events-none absolute right-[4.5rem] whitespace-nowrap rounded bg-white px-2 py-1 text-xs font-medium text-black opacity-0 transition-opacity group-hover:opacity-100">
            Chat with us
          </span>
        </motion.button>
      )}
    </>
  );
};
