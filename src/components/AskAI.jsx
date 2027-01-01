import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EMAIL } from "../data/projects";

const SUGGESTIONS = [
  "What is Sentinel-IAM?",
  "Does Manmoy know LangGraph?",
  "Is Manmoy open to freelance?",
];

const ASK_STORAGE_KEY = "manmoy_ask_chat_v1";
const INVITE_DELAY_MS = 900;
const INVITE_FALLBACK_MS = 3400;
const INVITE_DURATION_MS = 12000;
const INVITE_SCROLL_HIDE_PX = 90;
const INVITE_MOBILE_QUERY = "(max-width: 640px)";
const MUSIC_PROMPT_DONE_EVENT = "portfolio:music-prompt-done";
const MUSIC_PROMPT_FALLBACK_MS = 7800;

function loadStoredMessages() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(ASK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (message) =>
          message &&
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string"
      )
      .slice(-24)
      .map((message) =>
        message.role === "user"
          ? { role: "user", content: message.content }
          : {
              ...message,
              streaming: false,
              fallback: Boolean(message.fallback),
              interrupted: Boolean(message.interrupted),
              error: Boolean(message.error),
              sources: Array.isArray(message.sources) ? message.sources : [],
              actions: Array.isArray(message.actions) ? message.actions : [],
              followUps: Array.isArray(message.followUps) ? message.followUps : [],
            }
      );
  } catch {
    return [];
  }
}

const MOBILE_QUERY = "(max-width: 640px)";
const FLOATING_MAX_HEIGHT = 1120;
const FLOATING_MIN_HEIGHT = 620;
const FLOATING_MIN_VIEWPORT_RATIO = 0.72;
const TOPBAR_HEIGHT = 52;
const VIEWPORT_CHROME = TOPBAR_HEIGHT + 30;
const EMAIL_SPLIT = /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;
const EMAIL_EXACT = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const EXTERNAL_HREF = /^https?:\/\//i;

function isExternalHref(href) {
  return EXTERNAL_HREF.test(String(href || ""));
}

function stripRawLinks(text) {
  return String(text || "")
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.)[^)]+\)/gi, "$1")
    .replace(/\bhttps?:\/\/[^\s<>"')]+/gi, "")
    .replace(/\bwww\.[^\s<>"')]+/gi, "")
    .replace(/\b(?:github\.com|x\.com)\/[^\s<>"')]+/gi, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function renderLinkedText(text) {
  return stripRawLinks(text)
    .split(EMAIL_SPLIT)
    .map((part, index) =>
      EMAIL_EXACT.test(part) ? (
        <a
          key={`email-${index}`}
          className="ask-inline-link"
          href={`mailto:${part}`}
        >
          {part}
        </a>
      ) : (
        part
      )
    );
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, [query]);

  return matches;
}

function useIsMobile() {
  return useMediaQuery(MOBILE_QUERY);
}

export default function AskAI({ isOpen, onOpen, onClose }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState(loadStoredMessages);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(-1);
  const [inviteVisible, setInviteVisible] = useState(false);
  const [inviteLeaving, setInviteLeaving] = useState(false);
  const [floatingHeight, setFloatingHeight] = useState(null);
  const isMobile = useIsMobile();

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const panelRef = useRef(null);
  const headRef = useRef(null);
  const formRef = useRef(null);
  const footRef = useRef(null);
  const emptyRef = useRef(null);
  const messagesInnerRef = useRef(null);
  const abortRef = useRef(null);
  const pendingRef = useRef("");
  const doneInfoRef = useRef(null);
  const pumpRef = useRef(null);
  const copyTimerRef = useRef(null);
  const inviteShownRef = useRef(false);
  const inviteDismissedRef = useRef(false);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
    if (isOpen) {
      inviteDismissedRef.current = true;
      setInviteVisible(false);
      setInviteLeaving(false);
    }
  }, [isOpen]);

  // Floating window at every viewport width: start at a comfortable medium
  // height and grow with the conversation, capping at the viewport or 760px.
  const measureFloatingHeight = useCallback(() => {
    if (!isOpen) return;
    const head = headRef.current;
    const form = formRef.current;
    if (!head || !form) return;

    const formStyles = window.getComputedStyle(form);
    let formHeight =
      form.offsetHeight +
      (parseFloat(formStyles.marginTop) || 0) +
      (parseFloat(formStyles.marginBottom) || 0);

    const foot = footRef.current;
    if (foot) {
      const footStyles = window.getComputedStyle(foot);
      formHeight +=
        foot.offsetHeight +
        (parseFloat(footStyles.marginTop) || 0) +
        (parseFloat(footStyles.marginBottom) || 0);
    }

    let contentHeight = 0;
    if (messagesInnerRef.current) {
      contentHeight = messagesInnerRef.current.offsetHeight;
      if (listRef.current) {
        const listStyles = window.getComputedStyle(listRef.current);
        contentHeight +=
          (parseFloat(listStyles.paddingTop) || 0) +
          (parseFloat(listStyles.paddingBottom) || 0);
      }
    }

    const maxHeight = Math.min(
      FLOATING_MAX_HEIGHT,
      window.innerHeight - VIEWPORT_CHROME
    );
    const preferredMin = Math.max(
      FLOATING_MIN_HEIGHT,
      Math.round(window.innerHeight * FLOATING_MIN_VIEWPORT_RATIO)
    );
    const minHeight = Math.min(preferredMin, maxHeight);
    const naturalHeight = Math.ceil(head.offsetHeight + contentHeight + formHeight + 2);
    const next = Math.max(minHeight, Math.min(maxHeight, naturalHeight));
    setFloatingHeight((previous) => (previous === next ? previous : next));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const update = () => measureFloatingHeight();
    const frame = requestAnimationFrame(update);
    const observer =
      typeof ResizeObserver === "function" ? new ResizeObserver(update) : null;
    [
      headRef.current,
      formRef.current,
      footRef.current,
      messagesInnerRef.current,
    ].forEach((el) => {
      if (el) observer?.observe(el);
    });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [isOpen, measureFloatingHeight, messages.length]);

  // Focus the input while open, close on Escape. The page stays scrollable and
  // unblurred at every size.
  useEffect(() => {
    if (!isOpen) return undefined;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, isOpen]);

  // Abort any in-flight request and clear timers on unmount.
  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
      if (pumpRef.current) clearInterval(pumpRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    []
  );

  // Keep the conversation across reloads within this browser tab.
  useEffect(() => {
    if (messages.some((message) => message.streaming)) return;
    try {
      if (messages.length > 0) {
        window.sessionStorage.setItem(
          ASK_STORAGE_KEY,
          JSON.stringify(messages.slice(-24))
        );
      } else {
        window.sessionStorage.removeItem(ASK_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures; the chat still works for this page view.
    }
  }, [messages]);

  // Brief invitation after the preloader leaves. On small screens it waits for
  // the music prompt to collapse so the two never cover each other.
  useEffect(() => {
    let cancelled = false;
    let readyHandled = false;
    let revealTimer = null;
    let readyFallback = null;
    let musicFallback = null;
    let onMusicDone = null;

    const scheduleReveal = (delay) => {
      if (cancelled || inviteShownRef.current || inviteDismissedRef.current) return;
      revealTimer = window.setTimeout(() => {
        if (cancelled || inviteDismissedRef.current || isOpenRef.current) return;
        if (window.scrollY > INVITE_SCROLL_HIDE_PX) {
          inviteDismissedRef.current = true;
          return;
        }
        inviteShownRef.current = true;
        setInviteLeaving(false);
        setInviteVisible(true);
      }, delay);
    };

    const afterReady = () => {
      if (
        cancelled ||
        readyHandled ||
        inviteShownRef.current ||
        inviteDismissedRef.current
      ) {
        return;
      }
      readyHandled = true;
      window.clearTimeout(readyFallback);

      if (window.matchMedia(INVITE_MOBILE_QUERY).matches) {
        let settled = false;
        onMusicDone = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(musicFallback);
          scheduleReveal(350);
        };
        window.addEventListener(MUSIC_PROMPT_DONE_EVENT, onMusicDone, {
          once: true,
        });
        musicFallback = window.setTimeout(
          onMusicDone,
          MUSIC_PROMPT_FALLBACK_MS
        );
      } else {
        scheduleReveal(INVITE_DELAY_MS);
      }
    };

    if (window.__manmoyPreloaderDone) {
      afterReady();
    } else {
      window.addEventListener("portfolio:ready", afterReady, { once: true });
      readyFallback = window.setTimeout(afterReady, INVITE_FALLBACK_MS);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      window.clearTimeout(readyFallback);
      window.clearTimeout(musicFallback);
      window.removeEventListener("portfolio:ready", afterReady);
      if (onMusicDone) {
        window.removeEventListener(MUSIC_PROMPT_DONE_EVENT, onMusicDone);
      }
    };
  }, []);

  // Auto-collapse the invitation after ~12 seconds, or on scroll / Escape.
  useEffect(() => {
    if (!inviteVisible) return undefined;

    const dismiss = () => {
      inviteDismissedRef.current = true;
      setInviteLeaving(true);
    };
    const timer = window.setTimeout(dismiss, INVITE_DURATION_MS);
    const onScroll = () => {
      if (window.scrollY > INVITE_SCROLL_HIDE_PX) dismiss();
    };
    const onKey = (e) => {
      if (e.key === "Escape") dismiss();
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [inviteVisible]);

  // Let the invitation fade out before removing it from the DOM.
  useEffect(() => {
    if (!inviteLeaving) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        setInviteVisible(false);
        setInviteLeaving(false);
      },
      reduce ? 0 : 320
    );
    return () => window.clearTimeout(timer);
  }, [inviteLeaving]);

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
      sources: Array.isArray(info.sources) ? info.sources : [],
      actions: Array.isArray(info.actions) ? info.actions : [],
      followUps: Array.isArray(info.followUps) ? info.followUps : [],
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

  const ask = async (rawQuestion, baseMessages = messages) => {
    const question = String(rawQuestion ?? input).trim();
    const stillStreaming = messages.some((message) => message.streaming);
    if (!question || loading || stillStreaming) return;

    stopPump();
    pendingRef.current = "";
    doneInfoRef.current = null;
    setCopiedIndex(-1);

    const history = [...baseMessages, { role: "user", content: question }];
    setMessages([
      ...history,
      {
        role: "assistant",
        content: "",
        sources: [],
        actions: [],
        followUps: [],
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
          if (event.type === "delta" && typeof event.text === "string") {
            pendingRef.current += event.text;
            startPump();
          } else if (event.type === "done") {
            finished = true;
            doneInfoRef.current = {
              fallback: Boolean(event.fallback),
              interrupted: Boolean(event.interrupted),
              sources: Array.isArray(event.sources) ? event.sources : [],
              actions: Array.isArray(event.actions) ? event.actions : [],
              followUps: Array.isArray(event.followUps) ? event.followUps : [],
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
          actions: Array.isArray(data.actions) ? data.actions : [],
          followUps: Array.isArray(data.followUps) ? data.followUps : [],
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
          sources: [],
          actions: [
            {
              label: "Email Manmoy",
              href: `mailto:${EMAIL}`,
              external: false,
            },
          ],
          followUps: [],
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

  const copyAnswer = async (text, index) => {
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const field = document.createElement("textarea");
        field.value = text;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.top = "0";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.focus();
        field.select();
        copied = document.execCommand("copy");
        document.body.removeChild(field);
      } catch {
        copied = false;
      }
    }

    if (!copied) return;
    setCopiedIndex(index);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedIndex(-1), 1800);
  };

  const retryLast = () => {
    let lastUserIndex = -1;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        lastUserIndex = i;
        break;
      }
    }
    if (lastUserIndex < 0) return;
    ask(messages[lastUserIndex].content, messages.slice(0, lastUserIndex));
  };

  const startNewChat = () => {
    if (abortRef.current) abortRef.current.abort();
    stopPump();
    pendingRef.current = "";
    doneInfoRef.current = null;
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = null;
    setMessages([]);
    setInput("");
    setLoading(false);
    setCopiedIndex(-1);
    try {
      window.sessionStorage.removeItem(ASK_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const scrollToHash = (href) => {
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const handleInternalLink = (event, href) => {
    if (!href || !href.startsWith("#")) return;
    if (isMobile) {
      event.preventDefault();
      onClose();
      window.setTimeout(() => scrollToHash(href), 80);
    }
    // On tablet/desktop the browser scrolls normally and the chat stays open.
  };

  const lastIndex = messages.length - 1;
  const lastMessage = messages[lastIndex];
  const hasStreamingText = Boolean(
    lastMessage?.role === "assistant" &&
      lastMessage.streaming &&
      lastMessage.content
  );
  const busy = loading || messages.some((message) => message.streaming);
  const showInvite = inviteVisible && !isOpen;

  return (
    <>
      {showInvite && (
        <aside
          className={`ask-invite${inviteLeaving ? " is-leaving" : ""}`}
          aria-label="Ask AI suggestion"
          aria-live="polite"
        >
          <span className="ask-invite-above">
            <svg
              className="ask-invite-spark"
              viewBox="0 0 14 14"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M7 0.8C7.5 4 8.8 5.4 12.2 6.4C8.8 7 7.5 8.4 7 12C6.5 8.4 5.2 7 1.8 6.4C5.2 5.4 6.5 4 7 0.8Z" />
            </svg>
            Curious?
          </span>
          <p className="ask-invite-title">
            Know about{" "}
            <span className="ask-invite-name">
              Manmoy
              <svg
                className="ask-invite-underline"
                viewBox="0 0 100 12"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  pathLength="1"
                  d="M2 7C20 2.5 43 9.5 64 5.5C78 3 89 4.5 98 3.5"
                />
              </svg>
            </span>
            ?
          </p>
          <p className="ask-invite-sub">Ask his AI assistant.</p>
          <span className="ask-invite-cursor" aria-hidden="true">
            <svg viewBox="0 0 70 106" focusable="false">
              <path
                className="ask-arrow-body"
                pathLength="1"
                d="M12 27C9 20 18 12 29 9C43 5 58 10 63 23C67 34 60 45 49 48C40 51 27 51 25 43C24 36 34 32 42 37C49 42 49 53 53 64C57 75 50 85 40 90C35 92 31 94 27 95"
              />
              <path
                className="ask-arrow-head"
                pathLength="1"
                d="M29 72C28 80 27 88 27 95C38 94 49 97 59 102"
              />
            </svg>
            <span className="ask-invite-ring" />
            <span className="ask-invite-glint ask-invite-glint-a" />
            <span className="ask-invite-glint ask-invite-glint-b" />
          </span>
        </aside>
      )}

      <button
        type="button"
        className={`ask-toggle${isOpen ? " is-open" : ""}${
          showInvite ? " is-inviting" : ""
        }`}
        onClick={() => (isOpen ? onClose() : onOpen())}
        aria-expanded={isOpen}
        aria-controls="ask-panel"
        aria-label="Ask AI about Manmoy"
      >
        <span className="ask-toggle-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M10.4 3.4 12.1 8.5 17.2 10.2 12.1 11.9 10.4 17 8.7 11.9 3.6 10.2 8.7 8.5 10.4 3.4Z"
              fill="currentColor"
            />
            <path
              d="M18.1 13.9 18.9 16.2 21.2 17 18.9 17.8 18.1 20.1 17.3 17.8 15 17 17.3 16.2 18.1 13.9Z"
              fill="currentColor"
              opacity="0.82"
            />
          </svg>
        </span>
        <span className="ask-toggle-copy">
          <span className="ask-toggle-title">Ask AI</span>
          <span className="ask-toggle-sub">Portfolio assistant</span>
        </span>
      </button>

      {isOpen &&
        createPortal(
          <aside
            id="ask-panel"
            ref={panelRef}
            className={`ask-panel${messages.length > 0 ? " has-chat" : ""}`}
            style={
              floatingHeight
                ? { "--ask-panel-height": `${floatingHeight}px` }
                : undefined
            }
            role="dialog"
            aria-label="Ask AI about Manmoy"
          >
            <div className="ask-head" ref={headRef}>
              <span className="label">Ask about Manmoy</span>
              <div className="ask-head-actions">
                {messages.length > 0 && (
                  <button
                    type="button"
                    className="ask-new"
                    onClick={startNewChat}
                    aria-label="Start a new chat"
                  >
                    New chat
                  </button>
                )}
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
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            </div>

            {messages.length > 0 ? (
              <div className="ask-messages" ref={listRef} aria-live="polite">
                <div className="ask-messages-inner" ref={messagesInnerRef}>
                {messages.map((message, index) => {
                  const isLatestAssistant =
                    message.role === "assistant" && index === lastIndex;
                  return (
                    <div
                      key={`${message.role}-${index}`}
                      className={`ask-msg is-${message.role}${
                        message.error ? " is-error" : ""
                      }`}
                    >
                      {(message.content || !message.streaming) && (
                        <p className="ask-msg-text">
                          {renderLinkedText(message.content)}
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
                              key={`${source.label}-${source.href}`}
                              href={source.href}
                              target={
                                isExternalHref(source.href) ? "_blank" : undefined
                              }
                              rel={
                                isExternalHref(source.href)
                                  ? "noopener noreferrer"
                                  : undefined
                              }
                              onClick={(e) =>
                                handleInternalLink(e, source.href)
                              }
                            >
                              {source.label}
                              <span aria-hidden="true">
                                {isExternalHref(source.href) ? " ↗" : " ↓"}
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                      {isLatestAssistant &&
                        !message.streaming &&
                        message.actions?.length > 0 && (
                          <div className="ask-msg-actions">
                            {message.actions.map((action) => {
                              const external =
                                action.external ??
                                isExternalHref(action.href);
                              return (
                                <a
                                  key={`${action.label}-${action.href}`}
                                  className="ask-action"
                                  href={action.href}
                                  target={external ? "_blank" : undefined}
                                  rel={external ? "noopener noreferrer" : undefined}
                                  onClick={(e) =>
                                    handleInternalLink(e, action.href)
                                  }
                                >
                                  {action.label}
                                  {external && <span aria-hidden="true"> ↗</span>}
                                  {action.href.startsWith("#") && (
                                    <span aria-hidden="true"> ↓</span>
                                  )}
                                </a>
                              );
                            })}
                          </div>
                        )}
                      {isLatestAssistant &&
                        !message.streaming &&
                        !message.error &&
                        message.followUps?.length > 0 && (
                          <div className="ask-followups">
                            <span className="ask-followups-label">Follow up</span>
                            <div className="ask-followups-list">
                              {message.followUps.slice(0, 2).map((followUp) => (
                                <button
                                  key={followUp}
                                  type="button"
                                  className="ask-chip ask-followup"
                                  onClick={() => ask(followUp)}
                                  disabled={busy}
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      {isLatestAssistant &&
                        !message.streaming &&
                        (message.error || message.content) && (
                          <div className="ask-msg-tools">
                            {message.error ? (
                              <button
                                type="button"
                                className="ask-tool"
                                onClick={retryLast}
                                disabled={busy}
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M4 4v6h6" />
                                  <path d="M20 20v-6h-6" />
                                  <path d="M5.5 9a7 7 0 0 1 11.7-2.6L20 9M18.5 15a7 7 0 0 1-11.7 2.6L4 15" />
                                </svg>
                                Retry
                              </button>
                            ) : (
                              <button
                                type="button"
                                className={`ask-tool${copiedIndex === index ? " is-copied" : ""}`}
                                onClick={() => copyAnswer(message.content, index)}
                              >
                                {copiedIndex === index ? (
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                                  </svg>
                                ) : (
                                  <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <rect x="9" y="9" width="11" height="11" rx="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                  </svg>
                                )}
                                {copiedIndex === index ? "Copied" : "Copy answer"}
                              </button>
                            )}
                          </div>
                        )}
                    </div>
                  );
                })}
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
              </div>
            ) : (
              <div className="ask-empty" ref={emptyRef}>
                <p className="ask-greeting">
                  Hi! I can answer questions about Manmoy&apos;s projects, skills
                  and availability.
                </p>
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

            <form className="ask-form" ref={formRef} onSubmit={handleSubmit}>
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
            <p className="ask-foot" ref={footRef}>
              Verify anything important — answers can be wrong.
            </p>
          </aside>,
          document.body
        )}
    </>
  );
}
