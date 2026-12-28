import { useState, useRef, useEffect, useCallback } from "react";
import { useTheme } from "./ThemeProvider";

export default function WireToggle() {
  const { theme, toggle } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const [stretch, setStretch] = useState(0); // 0 to 1
  const [isStretched, setIsStretched] = useState(false);
  const wireRef = useRef(null);
  const startRef = useRef({ x: 0, y: 0 });
  const wirePathRef = useRef(null);

  const WIRE_LENGTH = 140; // stretched length between terminals
  const TERMINAL_RADIUS = 14;
  const THRESHOLD = 0.5;

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    startRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = useCallback(
    (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startRef.current.x;
      const dy = e.clientY - startRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const s = Math.min(Math.max(dist / WIRE_LENGTH, 0), 1);
      setStretch(s);
      if (s > THRESHOLD && !isStretched) {
        setIsStretched(true);
      }
    },
    [isDragging, isStretched]
  );

  const handleMouseUp = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);
    if (stretch > THRESHOLD) {
      toggle();
      setIsStretched(true);
    } else {
      setStretch(0);
      setIsStretched(false);
    }
  }, [stretch, toggle, isStretched]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Reset stretch when theme changes externally
  useEffect(() => {
    if (theme === "light") {
      setStretch(1);
      setIsStretched(true);
    } else {
      setStretch(0);
      setIsStretched(false);
    }
  }, [theme]);

  // SVG path for wire between two points
  const startX = 20;
  const startY = 20;
  const endX = 20 + stretch * WIRE_LENGTH;
  const endY = 20;

  const wirePath = `M ${startX} ${startY} Q ${(startX + endX) / 2} ${startY - 20 * stretch} ${endX} ${endY}`;

  const terminalColor = theme === "light" ? "#ffffff" : "#050505";
  const wireColor = stretch > THRESHOLD ? "#ffffff" : "#111827";

  return (
    <div className="wire-toggle-wrapper" onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <button
        className="wire-toggle-btn"
        onMouseDown={handleMouseDown}
        onClick={(e) => e.stopPropagation()}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        title={theme === "dark" ? "Stretch wire to light mode" : "Stretch wire to dark mode"}
      >
        <svg
          ref={wirePathRef}
          width="180"
          height="60"
          viewBox="0 0 180 60"
          style={{ overflow: "visible" }}
        >
          {/* Terminal circles */}
          <circle
            cx={startX}
            cy={startY}
            r={TERMINAL_RADIUS}
            fill={terminalColor}
            stroke={wireColor}
            strokeWidth="3"
          />
          <circle
            cx={endX}
            cy={endY}
            r={TERMINAL_RADIUS}
            fill={terminalColor}
            stroke={wireColor}
            strokeWidth="3"
          />
          {/* Wire path */}
          <path
            d={wirePath}
            fill="none"
            stroke={wireColor}
            strokeWidth="4"
            strokeLinecap="round"
            style={{
              transition: stretch > THRESHOLD ? "none" : "stroke-dashoffset 0.3s ease",
              strokeDasharray: stretch > THRESHOLD ? "0" : "100",
              strokeDashoffset: stretch > THRESHOLD ? 0 : 100,
            }}
          />
          {/* Stretch indicator dots along wire */}
          {[...Array(6)].map((_, i) => {
            const t = i / 5;
            const x = startX + (endX - startX) * t;
            const y = startY + (-20 * stretch) * 4 * t * (1 - t);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={4}
                fill={wireColor}
                style={{
                  opacity: stretch > 0.1 ? 1 : 0,
                  transition: "opacity 0.2s ease",
                }}
              />
            );
          })}
        </svg>
        <span className="wire-label">
          {theme === "dark" ? "Stretch → Light" : "Stretch → Dark"}
        </span>
      </button>
      <div className="wire-hint">
        {isDragging || isStretched
          ? theme === "dark"
            ? "Pull wire to switch"
            : "Pull wire to switch"
          : theme === "dark"
            ? "Stretch wire → Light mode"
            : "Stretch wire → Dark mode"}
      </div>
    </div>
  );
}
