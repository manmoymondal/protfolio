import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EMAIL } from "../data/projects";

const SUGGESTIONS = [
  "What is Sentinel-IAM?",
  "Does Manmoy know LangGraph?",
  "Is Manmoy open to freelance?",
];

export default function AskAI({ isOpen, onOpen, onClose }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const abortRef = useRef(null);
  const pendingRef = useRef("");
  const doneInfoRef = useRef(null);
  const pumpRef = useRef(null);

  // Focus the input, lock page scroll, and close on Escape while open.
  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, isOpen]);

  // Abort any in-flight request and clear the reveal timer on unmount.
  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
      if (pumpRef.current) clearInterval(pumpRef.current);
    },
    []
  );

  const stopPump = () => {
    if (pumpRef.current) {
      clearInterval(pumpRef.current);
      pumpRef.current = null;
    }
  };

  const patchLastAssistant = (patch) => {
    setMessages((prev) => {
      const lastIndex = prev.length - 1;
      if (lastIndex < 0 || prev[lastIndex].role !== "assistant") return prev;
      const next = [...prev];
      next[lastIndex] = { ...next[lastIndex], ...patch };
      return next;
    });
  };

  const appendToLastAssistant = (text) => {
    setMessages((prev) => {
      const lastIndex = prev.length - 1;
      if (lastIndex < 0 || prev[lastIndex].role !== "assistant") return prev;
      const next = [...prev];
      next[lastIndex] = {
        ...next[lastIndex],
        content: next[lastIndex].content + text,
      };
      return next;
    });
  };

  const applyDone = (info) => {
    patchLastAssistant({
      streaming: false,
      fallback: Boolean(info.fallback),
      interrupted: Boolean(info.interrupted),
    });
  };

  // Reveal streamed text smoothly even when network chunks arrive in bursts.
  const startPump = () => {
    if (pumpRef.current) return;
    pumpRef.current = setInterval(() => {
      const pending = pendingRef.current;
      if (pending) {
        // Larger backlog reveals a bit faster so latency stays low.
        const step = Math.max(2, Math.ceil(pending.length / 24));
        pendingRef.current = pending.slice(step);
        appendToLastAssistant(pending.slice(0, step));
        return;
      }
      if (doneInfoRef.current) {
        const info = doneInfoRef.current;
        doneInfoRef.current = null;
        stopPump();
        applyDone(info);
      }
    }, 18);
  };

  const finishIfIdle = () => {
    if (pendingRef.current || !doneInfoRef.current) return;
    const info = doneInfoRef.current;
    doneInfoRef.current = null;
    stopPump();
    applyDone(info);
  };

  const ask = async (rawQuestion) => {
    const question = String(rawQuestion ?? input).trim();
    const stillStreaming = messages.some((message) => message.streaming);
    if (!question || loading || stillStreaming) return;

    stopPump();
    pendingRef.current = "";
    doneInfoRef.current = null;

    const history = [...messages, { role: "user", content: question }];
    setMessages([
      ...history,
      {
        role: "assistant",
        content: "",
        sources: [],
        streaming: true,
        fallback: false,
      },
    ]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Assistant unavailable");
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("ndjson") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finished = false;

        const handleEvent = (event) => {
          if (!event || typeof event !== "object") return;
          if (event.type === "meta") {
            patchLastAssistant({
              sources: Array.isArray(event.sources) ? event.sources : [],
            });
          } else if (event.type === "delta" && typeof event.text === "string") {
            pendingRef.current += event.text;
            startPump();
          } else if (event.type === "done") {
            finished = true;
            doneInfoRef.current = {
              fallback: Boolean(event.fallback),
              interrupted: Boolean(event.interrupted),
            };
            finishIfIdle();
          } else if (event.type === "error") {
            throw new Error(event.message || "Assistant unavailable");
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newlineIndex = buffer.indexOf("\n");
          while (newlineIndex !== -1) {
            const line = buffer.slice(0, newlineIndex).trim();
            buffer = buffer.slice(newlineIndex + 1);
            newlineIndex = buffer.indexOf("\n");
            if (!line) continue;
            let event;
            try {
              event = JSON.parse(line);
            } catch {
              continue;
            }
            handleEvent(event);
          }
        }

        const tail = `${buffer}${decoder.decode()}`.trim();
        if (tail) {
          try {
            handleEvent(JSON.parse(tail));
          } catch {
            // Ignore a truncated trailing frame.
          }
        }
        if (!finished) {
          doneInfoRef.current = { interrupted: true };
          if (pendingRef.current) startPump();
          else finishIfIdle();
        }
      } else {
        const data = await response.json().catch(() => null);
        if (!data?.answer) {
          throw new Error(data?.error || "Assistant unavailable");
        }
        patchLastAssistant({
          content: data.answer,
          sources: Array.isArray(data.sources) ? data.sources : [],
          fallback: Boolean(data.fallback),
          streaming: false,
        });
      }
    } catch (error) {
      stopPump();
      pendingRef.current = "";
      doneInfoRef.current = null;
      if (error?.name === "AbortError") return;
      const message =
        error?.message && error.message !== "Failed to fetch"
          ? `${error.message} You can also email Manmoy at ${EMAIL}.`
          : `The assistant is unavailable right now. Email Manmoy at ${EMAIL}.`;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        const errorMessage = {
          role: "assistant",
          content: message,
          sources: [{ label: "Email Manmoy", href: `mailto:${EMAIL}` }],
          error: true,
          streaming: false,
          fallback: false,
        };
        if (last?.role === "assistant") {
          return [...prev.slice(0, -1), errorMessage];
        }
        return [...prev, errorMessage];
      });
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    ask();
  };

  const lastMessage = messages[messages.length - 1];
  const hasStreamingText = Boolean(
    lastMessage?.role === "assistant" &&
      lastMessage.streaming &&
      lastMessage.content
  );
  const busy = loading || messages.some((message) => message.streaming);

  return (
    <>
      <button
        type="button"
        className={`ask-toggle${isOpen ? " is-open" : ""}`}
        onClick={() => (isOpen ? onClose() : onOpen())}
        aria-expanded={isOpen}
        aria-controls="ask-panel"
        aria-label="Ask AI about Manmoy"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3.5 13.9 9.6 20 11.5l-6.1 1.9L12 19.5l-1.9-6.1L4 11.5l6.1-1.9L12 3.5Z" />
        </svg>
        <span>Ask AI</span>
      </button>

      {isOpen &&
        createPortal(
          <>
            <div
              className="ask-overlay"
              onClick={onClose}
              aria-hidden="true"
            />
            <aside
              id="ask-panel"
              className="ask-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Ask AI about Manmoy"
            >
              <div className="ask-head">
                <span className="label">Ask about Manmoy</span>
                <button
                  type="button"
                  className="ask-close"
                  onClick={onClose}
                  aria-label="Close assistant"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>

              {messages.length > 0 ? (
                <div className="ask-messages" ref={listRef} aria-live="polite">
                  {messages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={`ask-msg is-${message.role}${
                        message.error ? " is-error" : ""
                      }`}
                    >
                      {(message.content || !message.streaming) && (
                        <p className="ask-msg-text">
                          {message.content}
                          {message.streaming && (
                            <span className="ask-cursor" aria-hidden="true" />
                          )}
                        </p>
                      )}
                      {message.fallback && !message.streaming && (
                        <span className="ask-msg-note">
                          Instant answer — live AI is temporarily unavailable.
                        </span>
                      )}
                      {message.interrupted && !message.streaming && (
                        <span className="ask-msg-note">
                          Connection interrupted — ask again for a complete
                          answer.
                        </span>
                      )}
                      {!message.streaming && message.sources?.length > 0 && (
                        <div className="ask-msg-sources">
                          <span className="ask-sources-label">Sources</span>
                          {message.sources.map((source) => (
                            <a
                              key={source.href}
                              href={source.href}
                              target={
                                source.href.startsWith("#") ? undefined : "_blank"
                              }
                              rel={
                                source.href.startsWith("#")
                                  ? undefined
                                  : "noopener noreferrer"
                              }
                              onClick={() => {
                                if (source.href.startsWith("#")) onClose();
                              }}
                            >
                              {source.label}
                              <span aria-hidden="true"> ↗</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {loading && !hasStreamingText && (
                    <div className="ask-msg is-assistant is-typing">
                      <span className="ask-typing">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span>Thinking</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="ask-empty">
                  <span className="ask-empty-kicker">Suggested questions</span>
                  <div className="ask-suggestions">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="ask-chip"
                        onClick={() => ask(suggestion)}
                        disabled={loading}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form className="ask-form" onSubmit={handleSubmit}>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about projects, stack, availability…"
                  aria-label="Ask a question about Manmoy"
                  maxLength={300}
                  autoComplete="off"
                  spellCheck="false"
                />
                <button
                  type="submit"
                  className="ask-send"
                  disabled={!input.trim() || busy}
                  aria-label="Send question"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" />
                  </svg>
                </button>
              </form>

              <p className="ask-foot">
                AI answers from this portfolio. Verify anything important — or
                just email Manmoy.
              </p>
            </aside>
          </>,
          document.body
        )}
    </>
  );
}
