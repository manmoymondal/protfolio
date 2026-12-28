import { useRef, useState } from "react";
import { useTheme } from "./ThemeProvider";

const MAX_PULL = 22;
const THRESHOLD = 0.5;

/**
 * Compact hanging pull-cord that lives in the topbar.
 * Grab the knob and pull down to switch between obsidian and parchment themes.
 */
export default function HangingWireToggle() {
  const { theme, toggle } = useTheme();
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);

  const draggingRef = useRef(false);
  const pullRef = useRef(0);
  const startYRef = useRef(0);
  const lastPointerUpRef = useRef(0);

  const isLight = theme === "light";

  const handlePointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    draggingRef.current = true;
    pullRef.current = 0;
    startYRef.current = e.clientY;
    lastPointerUpRef.current = 0;
    setDragging(true);
    setPull(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const dy = Math.max(0, Math.min(e.clientY - startYRef.current, MAX_PULL));
    pullRef.current = dy / MAX_PULL;
    setPull(pullRef.current);
  };

  const endPull = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    lastPointerUpRef.current = Date.now();
    setDragging(false);
    if (pullRef.current >= THRESHOLD) toggle();
    pullRef.current = 0;
    setPull(0);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      /* noop */
    }
  };

  const target = isLight ? "dark" : "light";

  return (
    <div className="pull-cord">
      <button
        type="button"
        className={`pull-cord-btn${dragging ? " is-dragging" : ""}`}
        aria-label={`Switch to ${target} theme`}
        title={`Pull the cord for ${target} mode`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPull}
        onPointerCancel={endPull}
        onClick={(e) => {
          // Keyboard activation only — ignore any click synthesised after a drag.
          if (e.detail !== 0) return;
          if (Date.now() - lastPointerUpRef.current < 600) return;
          toggle();
        }}
      >
        <span className="pull-cord-mount" aria-hidden="true" />
        <span className="pull-cord-swing">
          <span
            className="pull-cord-wire"
            style={{ height: `${15 + pull * MAX_PULL}px` }}
            aria-hidden="true"
          />
          <span className="pull-cord-knob" aria-hidden="true" />
        </span>
      </button>
      <span className="pull-cord-tip" aria-hidden="true">
        Pull for <b>{target}</b>
      </span>
    </div>
  );
}
