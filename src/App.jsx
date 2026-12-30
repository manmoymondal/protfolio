import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeProvider, useTheme } from "./components/ThemeProvider";
import GrainOverlay from "./components/GrainOverlay";
import Canvas3D from "./components/Canvas3D";
import Preloader from "./components/Preloader";
import Topbar from "./components/Topbar";
import Intro from "./components/Intro";
import Stack from "./components/Stack";
import Projects from "./components/Projects";
import Activity from "./components/Activity";
import Contact from "./components/Contact";
import Toast from "./components/Toast";
import CommandPalette from "./components/CommandPalette";
import MusicPlayer from "./components/MusicPlayer";
import EmberCursor from "./components/EmberCursor";
import AskAI from "./components/AskAI";
import { EMAIL } from "./data/projects";
import { sections } from "./data/sections";

const BG_MODES = ["ON", "LOW", "OFF"];

function getInitialBgMode() {
  if (typeof window === "undefined") return "ON";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "OFF";
  const memory = navigator.deviceMemory;
  if (typeof memory === "number" && memory <= 4) return "LOW";
  return "ON";
}

function getInitialEmberCursor() {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem("manmoy_portfolio_ember_cursor") !== "off";
  } catch {
    return true;
  }
}

function Portfolio() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [emberCursor, setEmberCursor] = useState(getInitialEmberCursor);
  const [bgMode, setBgMode] = useState(getInitialBgMode);
  const [toast, setToast] = useState({ visible: false, message: "" });

  const toastTimer = useRef(null);

  useEffect(() => {
    document.body.classList.toggle("bg-3d-low", bgMode === "LOW");
    document.body.classList.toggle("bg-3d-off", bgMode === "OFF");
  }, [bgMode]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "manmoy_portfolio_ember_cursor",
        emberCursor ? "on" : "off"
      );
    } catch {
      // Ignore storage failures; the toggle still works for this session.
    }
  }, [emberCursor]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  // Quiet reveal-on-scroll for editorial blocks below the hero
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!nodes.length) return undefined;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      nodes.forEach((node) => {
        node.dataset.revealed = "true";
      });
      return undefined;
    }

    const root = document.documentElement;
    root.classList.add("has-reveal");

    let pending = [...nodes];

    const reveal = () => {
      if (!pending.length) return;
      const limit = window.innerHeight * 0.92;
      pending = pending.filter((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.top <= limit && rect.bottom >= 0) {
          node.dataset.revealed = "true";
          return false;
        }
        return true;
      });
    };

    reveal();
    window.addEventListener("scroll", reveal, { passive: true });
    window.addEventListener("resize", reveal);
    window.addEventListener("portfolio:ready", reveal);

    return () => {
      window.removeEventListener("scroll", reveal);
      window.removeEventListener("resize", reveal);
      window.removeEventListener("portfolio:ready", reveal);
      root.classList.remove("has-reveal");
    };
  }, []);

  const showToast = useCallback((message) => {
    setToast({ visible: true, message });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2200);
  }, []);

  const copyEmail = useCallback(async () => {
    let copied = false;

    // Preferred: async Clipboard API (available on https / localhost)
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(EMAIL);
        copied = true;
      }
    } catch {
      copied = false;
    }

    // Fallback: hidden textarea + execCommand for older / non-secure contexts
    if (!copied) {
      try {
        const field = document.createElement("textarea");
        field.value = EMAIL;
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

    showToast(copied ? `Copied — ${EMAIL}` : `Copy failed — ${EMAIL}`);
  }, [showToast]);

  // Global ⌘K / Ctrl+K opens the command palette
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cycleBg = useCallback(() => {
    setBgMode((prev) => BG_MODES[(BG_MODES.indexOf(prev) + 1) % BG_MODES.length]);
  }, []);

  const toggleEmberCursor = useCallback(() => {
    const next = !emberCursor;
    setEmberCursor(next);
    showToast(
      next ? "Ember cursor on" : "Ember cursor off — normal cursor restored"
    );
  }, [emberCursor, showToast]);

  const openAsk = useCallback(() => setAskOpen(true), []);
  const closeAsk = useCallback(() => setAskOpen(false), []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const commands = [
    {
      id: "ask-ai",
      label: "Ask AI about Manmoy",
      hint: "AI",
      action: () => setAskOpen(true),
    },
    ...sections.map((section) => ({
      id: `go-${section.id}`,
      label: `Go to ${section.label}`,
      hint: section.num,
      action: () => scrollToSection(section.id),
    })),
    {
      id: "theme",
      label:
        theme === "dark"
          ? "Switch to parchment (light) theme"
          : "Switch to obsidian (dark) theme",
      hint: "Theme",
      action: toggleTheme,
    },
    {
      id: "bg-3d",
      label: `Cycle 3D background (now ${bgMode})`,
      hint: "3D",
      action: cycleBg,
    },
    {
      id: "ember-cursor",
      label: emberCursor ? "Turn off ember cursor" : "Turn on ember cursor",
      hint: emberCursor ? "On" : "Off",
      action: toggleEmberCursor,
    },
    {
      id: "copy-email",
      label: "Copy email address",
      hint: EMAIL,
      action: copyEmail,
    },
    {
      id: "github",
      label: "Open GitHub — manmoymondal",
      hint: "↗",
      action: () =>
        window.open(
          "https://github.com/manmoymondal",
          "_blank",
          "noopener,noreferrer"
        ),
    },
  ];

  return (
    <div className="app">
      <GrainOverlay />
      <Canvas3D mode={bgMode} />
      <Preloader />

      <div className="page-rails" aria-hidden="true">
        <span className="page-rail page-rail-left" />
        <span className="page-rail page-rail-right" />
        <span className="page-margin-note page-margin-note-left">
          Manmoy Mondal — Portfolio
        </span>
        <span className="page-margin-note page-margin-note-right">
          Kolkata · West Bengal · UTC+5:30
        </span>
      </div>

      <Topbar onPaletteToggle={() => setPaletteOpen((prev) => !prev)} />

      <main>
        <Intro onCopyEmail={copyEmail} />
        <Stack />
        <Projects />
        <Activity />
      </main>

      <Contact />

      <Toast message={toast.message} visible={toast.visible} />

      <div className="hud">
        <AskAI isOpen={askOpen} onOpen={openAsk} onClose={closeAsk} />
      </div>

      <MusicPlayer />

      <EmberCursor enabled={emberCursor} />

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
      />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Portfolio />
    </ThemeProvider>
  );
}

export default App;
