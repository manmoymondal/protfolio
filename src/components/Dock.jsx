import { useEffect, useRef, useState } from "react";
import { sections } from "../data/sections";
import useActiveSection from "../hooks/useActiveSection";

const strokeProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const icons = {
  intro: (
    <svg viewBox="0 0 24 24" {...strokeProps}>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </svg>
  ),
  stack: (
    <svg viewBox="0 0 24 24" {...strokeProps}>
      <path d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16 8.5 4.5 8.5-4.5" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 24 24" {...strokeProps}>
      <path d="M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V7.5Z" />
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 24 24" {...strokeProps}>
      <path d="M3 12h3.5l2.5-7 4 14 2.5-7H21" />
    </svg>
  ),
  contact: (
    <svg viewBox="0 0 24 24" {...strokeProps}>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  ),
};

const MAX_LIFT = 0.4;
const FALLOFF = 46;

/**
 * Floating glass section dock — quick jumps between sections.
 * Icons magnify toward the cursor like a desktop dock.
 * Desktop only; smaller viewports use the topbar menu instead.
 */
export default function Dock() {
  const active = useActiveSection();
  const itemRefs = useRef([]);
  const frameRef = useRef(0);
  const [scales, setScales] = useState([]);

  const handlePointerMove = (e) => {
    if (e.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const x = e.clientX;
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0;
      const next = itemRefs.current.map((el) => {
        if (!el) return 1;
        const r = el.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const d = x - center;
        return 1 + MAX_LIFT * Math.exp(-(d * d) / (2 * FALLOFF * FALLOFF));
      });
      setScales(next);
    });
  };

  const resetScales = () => {
    if (frameRef.current) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    }
    setScales((prev) => (prev.length ? [] : prev));
  };

  useEffect(
    () => () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  return (
    <nav
      className="dock"
      aria-label="Section shortcuts"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetScales}
      onBlur={resetScales}
    >
      {sections.map((section, i) => (
        <a
          key={section.id}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          href={section.href}
          className={`dock-item${active === section.id ? " is-active" : ""}`}
          aria-label={`${section.num} ${section.label}`}
          aria-current={active === section.id ? "true" : undefined}
        >
          <span
            className="dock-icon"
            style={{ "--s": scales[i] ?? 1 }}
          >
            {icons[section.id]}
          </span>
          <span className="dock-tip" aria-hidden="true">
            {section.num} {section.label}
          </span>
        </a>
      ))}
    </nav>
  );
}
