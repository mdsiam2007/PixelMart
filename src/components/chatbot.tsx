"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Expand, MessageCircle, RotateCcw, SendHorizonal, Sparkles, Star, Trash2, X } from "lucide-react";
import { z } from "zod";
import { apiData, errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth-client";
import { money } from "@/lib/format";

interface ChatProduct {
  id: string;
  name: string;
  price: number;
  rating: number;
  thumbnailUrl?: string;
  categoryName?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  products?: ChatProduct[];
}

interface ChatResponse {
  reply: string;
  products?: ChatProduct[];
  provider?: string;
  model?: string;
}

const STORAGE_KEY = "pixelmart-chat-history";
const SYNC_EVENT = "pixelmart-chat-updated";

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm your PixelMart Assistant. Ask me to find a product, explain how buying or selling works, or help with wishlist, compare and coupons.",
};

const SUGGESTIONS = [
  "Show me a good UI kit",
  "How do I become a seller?",
  "How does payment work?",
  "Find templates under $30",
];

const messageSchema = z.string().trim().min(1).max(2000);

const WELCOME_LIST: ChatMessage[] = [WELCOME];
let cachedRaw: string | null | undefined;
let cachedMessages: ChatMessage[] = WELCOME_LIST;

function parseHistory(raw: string | null): ChatMessage[] {
  if (!raw) return WELCOME_LIST;
  try {
    const parsed = JSON.parse(raw) as ChatMessage[];
    if (!Array.isArray(parsed) || parsed.length === 0) return WELCOME_LIST;
    const clean = parsed.filter(
      (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string",
    );
    return clean.length > 0 ? clean : WELCOME_LIST;
  } catch {
    return WELCOME_LIST;
  }
}

function getHistorySnapshot(): ChatMessage[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedMessages = parseHistory(raw);
  }
  return cachedMessages;
}

function getServerHistorySnapshot(): ChatMessage[] {
  return WELCOME_LIST;
}

function subscribeHistory(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) onChange();
  };
  window.addEventListener(SYNC_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SYNC_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function saveHistory(messages: ChatMessage[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-50)));
  } catch {
    // Storage full/blocked: chat still works for this session.
  }
  window.dispatchEvent(new Event(SYNC_EVENT));
}

/**
 * Shared chat state for the floating widget and the /ai-assistant page.
 * History lives in localStorage and syncs between the two surfaces.
 */
function useChat() {
  const messages = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  const update = useCallback((next: ChatMessage[]) => {
    saveHistory(next);
  }, []);

  const ask = useCallback(
    async (history: ChatMessage[]) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      setError(null);
      try {
        const payload = history
          .slice(-20)
          .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
        const data = await apiData<ChatResponse>("/ai/chat", {
          method: "POST",
          body: JSON.stringify({ messages: payload }),
        });
        const reply = typeof data?.reply === "string" && data.reply.trim()
          ? data.reply
          : "Sorry, I could not come up with an answer. Please try asking differently.";
        update([
          ...history,
          {
            role: "assistant",
            content: reply,
            products: Array.isArray(data?.products) ? data.products.slice(0, 6) : undefined,
          },
        ]);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [update],
  );

  const send = useCallback(
    (raw: string) => {
      const parsed = messageSchema.safeParse(raw);
      if (!parsed.success || loadingRef.current) return false;
      const next = [...messages, { role: "user" as const, content: parsed.data }];
      update(next);
      void ask(next);
      return true;
    },
    [messages, update, ask],
  );

  const retry = useCallback(() => {
    if (messages[messages.length - 1]?.role === "user") void ask(messages);
  }, [messages, ask]);

  const clear = useCallback(() => {
    setError(null);
    update([WELCOME]);
  }, [update]);

  return { messages, loading, error, send, retry, clear };
}

function ProductMiniCard({ product, onNavigate }: { product: ChatProduct; onNavigate?: () => void }) {
  return (
    <Link
      href={`/products/${product.id}`}
      onClick={onNavigate}
      className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-ink/[0.06] transition hover:ring-violet/40"
    >
      {product.thumbnailUrl ? (
        <Image
          src={product.thumbnailUrl}
          alt=""
          width={56}
          height={42}
          className="h-[42px] w-14 shrink-0 rounded-xl object-cover"
        />
      ) : (
        <span className="grid h-[42px] w-14 shrink-0 place-items-center rounded-xl bg-violet/10 text-violet">
          <Sparkles className="h-5 w-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-extrabold text-ink">{product.name}</span>
        <span className="mt-0.5 flex items-center gap-2 text-xs font-bold text-slate-500">
          <span className="text-violet">{money(product.price)}</span>
          {product.rating > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          )}
          {product.categoryName && <span className="truncate">{product.categoryName}</span>}
        </span>
      </span>
    </Link>
  );
}

export function ChatPanel({
  variant,
  onClose,
}: {
  variant: "widget" | "page";
  onClose?: () => void;
}) {
  const { messages, loading, error, send, retry, clear } = useChat();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, error]);

  useEffect(() => {
    if (variant === "widget") inputRef.current?.focus();
  }, [variant]);

  function submit() {
    if (send(draft)) setDraft("");
  }

  const showSuggestions = messages.length <= 1 && !loading;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-cream">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-ink/[0.06] bg-white px-4 py-3">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#7c5cff] to-[#5433d6] text-white shadow-[0_8px_18px_rgba(108,76,241,0.35)]">
          <Sparkles className="h-5 w-5" />
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-ink sm:text-[15px]">PixelMart Assistant</p>
          <p className="truncate text-xs font-bold text-emerald-600">Online — replies in seconds</p>
        </div>
        <button
          type="button"
          onClick={clear}
          aria-label="Clear chat"
          title="Clear chat"
          className="rounded-full p-2 text-slate-500 transition hover:bg-ink/[0.05] hover:text-ink"
        >
          <Trash2 className="h-[18px] w-[18px]" />
        </button>
        {variant === "widget" && (
          <>
            <Link
              href="/ai-assistant"
              onClick={onClose}
              aria-label="Open full AI Assistant page"
              title="Open full page"
              className="rounded-full p-2 text-slate-500 transition hover:bg-ink/[0.05] hover:text-ink"
            >
              <Expand className="h-[18px] w-[18px]" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="rounded-full p-2 text-slate-500 transition hover:bg-ink/[0.05] hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Messages */}
      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.map((message, index) => (
          <div key={index} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={message.role === "user" ? "max-w-[85%]" : "w-full max-w-[92%]"}>
              <div
                className={
                  message.role === "user"
                    ? "whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-gradient-to-br from-[#7c5cff] to-[#5433d6] px-4 py-2.5 text-[15px] leading-6 text-white shadow-[0_8px_20px_rgba(108,76,241,0.28)]"
                    : "whitespace-pre-wrap break-words rounded-3xl rounded-bl-lg bg-white px-4 py-2.5 text-[15px] leading-6 text-ink shadow-sm ring-1 ring-ink/[0.05]"
                }
              >
                {message.content}
              </div>
              {message.products && message.products.length > 0 && (
                <div className="mt-2 space-y-2">
                  {message.products.map((product) => (
                    <ProductMiniCard key={product.id} product={product} onNavigate={onClose} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start" aria-label="Assistant is typing">
            <div className="flex items-center gap-1.5 rounded-3xl rounded-bl-lg bg-white px-4 py-3.5 shadow-sm ring-1 ring-ink/[0.05]">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="h-2 w-2 animate-bounce rounded-full bg-violet"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200">
            <p>{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-red-700 shadow-sm transition hover:text-red-600"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Try again
            </button>
          </div>
        )}

        {showSuggestions && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => send(suggestion)}
                className="rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-violet shadow-sm ring-1 ring-violet/25 transition hover:bg-violet hover:text-white"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Composer */}
      <div
        className="border-t border-ink/[0.06] bg-white px-3 py-3"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor={variant === "widget" ? "chat-input-widget" : "chat-input-page"}>
            Message PixelMart Assistant
          </label>
          <textarea
            id={variant === "widget" ? "chat-input-widget" : "chat-input-page"}
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            maxLength={2000}
            placeholder="Ask about products, buying, selling…"
            className="max-h-28 min-h-[44px] flex-1 resize-none rounded-3xl bg-cream px-4 py-2.5 text-base leading-6 text-ink outline-none ring-1 ring-ink/[0.07] placeholder:text-slate-400 focus:ring-2 focus:ring-violet/50"
          />
          <button
            type="button"
            onClick={submit}
            disabled={loading || !draft.trim()}
            aria-label="Send message"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#7c5cff] to-[#5433d6] text-white shadow-[0_10px_22px_rgba(108,76,241,0.35)] transition hover:-translate-y-0.5 disabled:opacity-45 disabled:hover:translate-y-0"
          >
            <SendHorizonal className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] font-semibold text-slate-400">
          AI answers can be imperfect — please verify prices and details on the product page.
        </p>
      </div>
    </div>
  );
}

/**
 * Floating chatbot for public pages. Hidden on the dedicated /ai-assistant
 * page (the full chat is already there) and inside dashboards, where the
 * dashboard shell/modal/bottom-nav already compete for the same corners.
 * On mobile it floats above the logged-in bottom navigation.
 */
export function ChatbotWidget() {
  const pathname = usePathname();
  const { user, isPending } = useSessionUser();
  const [open, setOpen] = useState(false);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname.startsWith("/dashboard") || pathname === "/ai-assistant" || /^\/products\/[^/]+\/landing$/.test(pathname)) return null;

  const loggedIn = !isPending && Boolean(user);
  // Above the mobile bottom nav (4.25rem + safe area) when it is visible;
  // product pages also carry a sticky buy bar, so float above that too.
  const onProductPage = pathname.startsWith("/products/");
  const buttonBottom = onProductPage
    ? loggedIn
      ? "calc(10.25rem + env(safe-area-inset-bottom))"
      : "calc(6.25rem + env(safe-area-inset-bottom))"
    : loggedIn
      ? "calc(5.25rem + env(safe-area-inset-bottom))"
      : "calc(1.25rem + env(safe-area-inset-bottom))";

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="PixelMart Assistant chat"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed inset-x-3 bottom-[calc(var(--chat-bottom)+4.25rem)] z-40 overflow-hidden rounded-[1.75rem] shadow-[0_28px_70px_rgba(22,20,43,0.35)] ring-1 ring-ink/10 sm:inset-x-auto sm:right-5 sm:w-[400px] md:bottom-[6.5rem] md:right-6"
            style={{
              "--chat-bottom": buttonBottom,
              height: "min(600px, calc(100dvh - 11rem))",
            } as CSSProperties}
          >
            <ChatPanel variant="widget" onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close PixelMart Assistant" : "Chat with PixelMart Assistant"}
        aria-expanded={open}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-[var(--chat-bottom)] right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#7c5cff] via-[#6c4cf1] to-[#5433d6] text-white shadow-[0_16px_36px_rgba(108,76,241,0.45)] ring-1 ring-white/30 md:bottom-6 md:right-6"
        style={{ "--chat-bottom": buttonBottom } as CSSProperties}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-coral text-white ring-2 ring-cream">
            <Sparkles className="h-3 w-3" />
          </span>
        )}
      </motion.button>
    </>
  );
}
