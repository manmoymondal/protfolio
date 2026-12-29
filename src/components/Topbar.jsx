import { useEffect, useRef, useState } from "react";
import HangingWireToggle from "./HangingWireToggle";
import Dock from "./Dock";
import { sections } from "../data/sections";
import useActiveSection from "../hooks/useActiveSection";

function formatClock(date) {
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function Topbar({ onPaletteToggle }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [time, setTime] = useState(() => formatClock(new Date()));
  const active = useActiveSection();
  const activeSection = sections.find((section) => section.id === active) ?? sections[0];
  const progressRef = useRef(null);

  // Scroll progress line along the bottom edge of the top bar
  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Live local clock
  useEffect(() => {
    const tick = setInterval(() => setTime(formatClock(new Date())), 1000);
    return () => clearInterval(tick);
  }, []);

  // Close the mobile menu on Escape
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
      <header className="topbar">
        <div
          key={activeSection.id}
          className="topbar-section"
          aria-label={`Current section: ${activeSection.label}`}
        >
          <span className="topbar-section-no">{activeSection.num}</span>
          <span className="topbar-section-line" aria-hidden="true" />
          <span className="topbar-section-label">{activeSection.label}</span>
        </div>
        <Dock />
        <span ref={progressRef} className="scroll-progress" aria-hidden="true" />
        <div className="topbar-right">
          <div className="status-time" aria-label="Local time">
            <span className="status-dot" aria-hidden="true" />
            <span>{time}</span>
          </div>

          <button
            type="button"
            className="palette-btn"
            onClick={onPaletteToggle}
            aria-label="Search site and commands"
            title="Search (⌘K)"
          >
            <span className="palette-btn-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </span>
            <span className="palette-btn-divider" aria-hidden="true" />
            <span className="palette-btn-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>

          <HangingWireToggle />

          <button
            type="button"
            className="menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? "CLOSE" : "MENU"}
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile navigation">
          {sections.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className={active === link.id ? "is-active" : ""}
              onClick={() => setMenuOpen(false)}
            >
              <span>
                {link.num} — {link.label.toUpperCase()}
              </span>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
