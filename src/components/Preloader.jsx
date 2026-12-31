import { useEffect, useRef, useState } from "react";
import { ROLE_CENTERS, ROLE_RIBBONS } from "../data/roleInk";
import {
  NAME_CENTERS,
  NAME_RIBBONS,
  ROLE_SCALE,
  ROLE_TX,
  ROLE_TY,
  STAGE_H,
  STAGE_W,
  UNDERLINE_CENTER,
  UNDERLINE_RIBBON,
} from "../data/signature";

const WRITE_DELAY = 140;
const NAME_DURATION = 1500;
const TO_UNDERLINE_MS = 130;
const UNDERLINE_DURATION = 400;
const TO_ROLE_MS = 230;
const ROLE_DURATION = 1350;
const PEN_EXIT_MS = 300;
const BEAT_MS = 160;

const WRITE_TOTAL_MS =
  NAME_DURATION +
  TO_UNDERLINE_MS +
  UNDERLINE_DURATION +
  TO_ROLE_MS +
  ROLE_DURATION +
  PEN_EXIT_MS;

const MIN_SHOW_MS = WRITE_DELAY + WRITE_TOTAL_MS + BEAT_MS;
const MAX_LOAD_WAIT_MS = 1100;
const EXIT_MS = 1060;

const BASE_TILT = 34;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function notifyReady() {
  if (typeof window === "undefined") return;
  document.documentElement.classList.add("is-ready");
  window.__manmoyPreloaderDone = true;
  window.dispatchEvent(new Event("portfolio:ready"));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function smooth(value) {
  return value * value * (3 - 2 * value);
}

function easeHand(value) {
  return 0.9 * value + 0.1 * smooth(value);
}

function travelPoint(from, to, t, arc) {
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - arc - Math.abs(to.x - from.x) * 0.025;
  const mt = 1 - t;
  return {
    x: mt * mt * from.x + 2 * mt * t * cx + t * t * to.x,
    y: mt * mt * from.y + 2 * mt * t * cy + t * t * to.y,
  };
}

function toStageRole(point) {
  return {
    x: ROLE_TX + point.x * ROLE_SCALE,
    y: ROLE_TY + point.y * ROLE_SCALE,
  };
}

export default function Preloader() {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? "done" : "intro"));
  const [progress, setProgress] = useState(0);
  const reducedRef = useRef(phase === "done");

  const nameMaskRefs = useRef([]);
  const underlineMaskRef = useRef(null);
  const roleMaskRefs = useRef([]);
  const nameCenterRefs = useRef([]);
  const underlineCenterRef = useRef(null);
  const roleCenterRefs = useRef([]);
  const penRef = useRef(null);
  const penTiltRef = useRef(null);

  useEffect(() => {
    if (reducedRef.current) return undefined;

    let frame = 0;
    const start = performance.now();

    const tick = (now) => {
      const next = Math.min(1, (now - start) / MIN_SHOW_MS);
      setProgress(Math.round(next * 100));
      if (next < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (reducedRef.current) {
      notifyReady();
      return undefined;
    }

    const root = document.documentElement;
    const scrollbarWidth = window.innerWidth - root.clientWidth;

    root.classList.add("is-preloading");
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    let loadTimer = null;
    let doneTimer = null;
    let ready = false;

    const finish = () => {
      if (ready) return;
      ready = true;
      root.classList.add("is-ready");
      setPhase("leaving");
      doneTimer = window.setTimeout(() => {
        setPhase("done");
        root.classList.remove("is-preloading");
        document.body.style.paddingRight = "";
        notifyReady();
      }, EXIT_MS);
    };

    const minTimer = window.setTimeout(() => {
      if (document.readyState === "complete") {
        finish();
        return;
      }
      window.addEventListener("load", finish, { once: true });
      loadTimer = window.setTimeout(finish, MAX_LOAD_WAIT_MS);
    }, MIN_SHOW_MS);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(loadTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("load", finish);
      root.classList.remove("is-preloading");
      document.body.style.paddingRight = "";
    };
  }, []);

  // Drive the ink mask and pen through the full writing sequence:
  // name -> backward underline -> role -> pen exit.
  useEffect(() => {
    if (reducedRef.current) return undefined;

    const nameMasks = nameMaskRefs.current.filter(Boolean);
    const roleMasks = roleMaskRefs.current.filter(Boolean);
    const nameCenters = nameCenterRefs.current.filter(Boolean);
    const roleCenters = roleCenterRefs.current.filter(Boolean);
    const underlineMask = underlineMaskRef.current;
    const underlineCenter = underlineCenterRef.current;
    const pen = penRef.current;
    const tilt = penTiltRef.current;

    if (
      nameCenters.length !== NAME_CENTERS.length ||
      roleCenters.length !== ROLE_CENTERS.length ||
      nameMasks.length !== NAME_CENTERS.length ||
      roleMasks.length !== ROLE_CENTERS.length ||
      !underlineMask ||
      !underlineCenter ||
      !pen ||
      !tilt
    ) {
      return undefined;
    }

    // Flat ink order: name strokes, underline, role strokes.
    const masks = [...nameMasks, underlineMask, ...roleMasks];
    const inkDefs = [
      ...nameCenters.map((path) => ({ path, toStage: (p) => p, kind: "name" })),
      { path: underlineCenter, toStage: (p) => p, kind: "underline" },
      ...roleCenters.map((path) => ({ path, toStage: toStageRole, kind: "role" })),
    ];

    const maskLengths = masks.map((path) => path.getTotalLength());
    const inkLengths = inkDefs.map((def) => def.path.getTotalLength());
    const inkStarts = inkDefs.map((def) => def.toStage(def.path.getPointAtLength(0)));
    const inkEnds = inkDefs.map((def, index) =>
      def.toStage(def.path.getPointAtLength(inkLengths[index])),
    );

    const nameInkCount = NAME_CENTERS.length;
    const underlineIndex = nameInkCount;
    const roleStartIndex = nameInkCount + 1;
    const roleInkCount = ROLE_CENTERS.length;
    const lastInkIndex = roleStartIndex + roleInkCount - 1;

    const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

    const firstStart = inkStarts[0];
    const lastEnd = inkEnds[lastInkIndex];
    const entryFrom = { x: firstStart.x + 230, y: firstStart.y - 140 };
    const exitTo = { x: lastEnd.x + 260, y: lastEnd.y - 190 };

    const schedule = [];
    let clock = 0;
    let completedInk = 0;

    const push = (piece) => {
      piece.start = clock;
      if (piece.kind === "ink") {
        piece.index = completedInk;
        completedInk += 1;
      } else {
        piece.doneCount = completedInk;
      }
      clock += piece.duration;
      schedule.push(piece);
    };

    const pushWeighted = (pieces, totalDuration) => {
      const rawTotal = pieces.reduce((sum, piece) => sum + piece.raw, 0);
      const scale = totalDuration / rawTotal;
      for (const piece of pieces) {
        const { raw, ...rest } = piece;
        push({ ...rest, duration: raw * scale });
      }
    };

    // 1. Pen enters and writes the full name.
    const namePieces = [
      { kind: "travel", mode: "enter", from: entryFrom, to: inkStarts[0], raw: 150 },
    ];
    for (let i = 0; i < nameInkCount; i += 1) {
      namePieces.push({ kind: "ink", raw: 12 + inkLengths[i] * 0.088 });
      if (i < nameInkCount - 1) {
        namePieces.push({
          kind: "travel",
          mode: "hop",
          from: inkEnds[i],
          to: inkStarts[i + 1],
          raw: 46 + distance(inkEnds[i], inkStarts[i + 1]) * 0.075,
        });
      }
    }
    pushWeighted(namePieces, NAME_DURATION);

    // 2. Pen glides to the end of the name and draws the underline backwards.
    push({
      kind: "travel",
      mode: "hop",
      from: inkEnds[nameInkCount - 1],
      to: inkStarts[underlineIndex],
      duration: TO_UNDERLINE_MS,
    });
    push({ kind: "ink", duration: UNDERLINE_DURATION });

    // 3. Pen moves to the head of the role line and writes it.
    push({
      kind: "travel",
      mode: "hop",
      from: inkEnds[underlineIndex],
      to: inkStarts[roleStartIndex],
      duration: TO_ROLE_MS,
    });
    const rolePieces = [];
    for (let i = 0; i < roleInkCount; i += 1) {
      const flatIndex = roleStartIndex + i;
      rolePieces.push({
        kind: "ink",
        raw: 8 + inkLengths[flatIndex] * 0.09,
      });
      if (i < roleInkCount - 1) {
        rolePieces.push({
          kind: "travel",
          mode: "hop",
          from: inkEnds[flatIndex],
          to: inkStarts[flatIndex + 1],
          raw: 22 + distance(inkEnds[flatIndex], inkStarts[flatIndex + 1]) * 0.04,
        });
      }
    }
    pushWeighted(rolePieces, ROLE_DURATION);

    // 4. Pen lifts away.
    push({
      kind: "travel",
      mode: "exit",
      from: lastEnd,
      to: exitTo,
      duration: PEN_EXIT_MS,
    });

    for (let i = 0; i < masks.length; i += 1) {
      masks[i].style.strokeDasharray = `${maskLengths[i]} ${maskLengths[i]}`;
      masks[i].style.strokeDashoffset = `${maskLengths[i]}`;
    }

    const reveal = (piece, eased) => {
      for (let i = 0; i < masks.length; i += 1) {
        let offset;
        if (piece.kind === "ink") {
          if (i < piece.index) offset = 0;
          else if (i === piece.index) offset = maskLengths[i] * (1 - eased);
          else offset = maskLengths[i];
        } else {
          offset = i < piece.doneCount ? 0 : maskLengths[i];
        }
        masks[i].style.strokeDashoffset = `${offset}`;
      }
    };

    const startedAt = performance.now();
    let raf = 0;
    let currentTilt = BASE_TILT;
    let currentLift = 0;
    let currentX = entryFrom.x;
    let currentY = entryFrom.y;
    let previousTime = startedAt;

    const render = (now) => {
      const elapsed = now - startedAt - WRITE_DELAY;

      if (elapsed < 0) {
        pen.style.opacity = "0";
        raf = requestAnimationFrame(render);
        return;
      }

      if (elapsed >= WRITE_TOTAL_MS + 20) {
        for (const mask of masks) mask.style.strokeDashoffset = "0";
        pen.style.opacity = "0";
        return;
      }

      let piece = schedule[schedule.length - 1];
      for (const item of schedule) {
        if (elapsed >= item.start && elapsed < item.start + item.duration) {
          piece = item;
          break;
        }
      }

      const local = clamp((elapsed - piece.start) / piece.duration, 0, 1);
      let point;
      let targetTilt = BASE_TILT;
      let targetOpacity = 1;
      let targetLift = 0;

      if (piece.kind === "ink") {
        const eased = easeHand(local);
        reveal(piece, eased);
        const def = inkDefs[piece.index];
        const length = inkLengths[piece.index];
        const at = length * eased;
        point = def.toStage(def.path.getPointAtLength(at));
        const span = Math.max(4, length * 0.012);
        const before = def.toStage(def.path.getPointAtLength(Math.max(0, at - span)));
        const after = def.toStage(
          def.path.getPointAtLength(Math.min(length, at + span)),
        );
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const tangent =
          Math.hypot(dx, dy) < 0.001 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI;
        targetTilt =
          def.kind === "underline"
            ? BASE_TILT
            : BASE_TILT + clamp(tangent * 0.07, -3, 3);
        targetOpacity = 1;
        targetLift = 0;
      } else {
        reveal(piece, 0);
        const eased = smooth(local);
        const arc = piece.mode === "hop" ? 26 : 16;
        point = travelPoint(piece.from, piece.to, eased, arc);
        targetTilt = BASE_TILT;
        targetLift = piece.mode === "hop" ? Math.sin(Math.PI * local) * 5 : 0;
        if (piece.mode === "enter") {
          targetOpacity = smooth(clamp(local / 0.42, 0, 1));
        } else if (piece.mode === "exit") {
          targetOpacity = 1 - smooth(clamp((local - 0.28) / 0.72, 0, 1));
        }
      }

      const dt = clamp(now - previousTime, 8, 48);
      previousTime = now;
      const tiltFollow = 1 - Math.exp(-dt / 140);
      currentTilt += (targetTilt - currentTilt) * tiltFollow;
      const liftFollow = 1 - Math.exp(-dt / 60);
      currentLift += (targetLift - currentLift) * liftFollow;
      const posFollow = 1 - Math.exp(-dt / 13);
      currentX += (point.x - currentX) * posFollow;
      currentY += (point.y - currentY) * posFollow;

      pen.style.left = `${(currentX / STAGE_W) * 100}%`;
      pen.style.top = `${(currentY / STAGE_H) * 100}%`;
      pen.style.setProperty("--pen-lift", `${currentLift.toFixed(2)}px`);
      pen.style.opacity = clamp(targetOpacity, 0, 1).toFixed(2);
      tilt.style.transform = `rotate(${currentTilt.toFixed(2)}deg)`;

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`preloader${phase === "leaving" ? " is-leaving" : ""}`}
      aria-hidden="true"
    >
      <div className="preloader-grain" />

      <div className="preloader-top">
        <span>Manmoy Mondal — Portfolio</span>
        <span className="preloader-status">
          <span className="preloader-dot" />
          <span>{progress >= 100 ? "Ready" : "Loading"}</span>
          <span className="preloader-percent">
            0x{Math.round((progress / 100) * 255).toString(16).toUpperCase().padStart(2, "0")}
          </span>
        </span>
      </div>

      <span
        className="preloader-progress"
        style={{ transform: `scaleX(${progress / 100})` }}
      />

      <div className="preloader-center">
        <div className="preloader-stage">
          <div className="preloader-stage-text">
            <svg
              viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
              role="img"
              aria-label="Manmoy Mondal — Backend & AI Agent Developer"
              focusable="false"
            >
              <defs>
                <mask
                  id="preInkMask"
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width={STAGE_W}
                  height={STAGE_H}
                >
                  {NAME_CENTERS.map((d, index) => (
                    <path
                      key={`nm-${index}`}
                      ref={(el) => {
                        if (el) nameMaskRefs.current[index] = el;
                      }}
                      d={d}
                      fill="none"
                      stroke="#fff"
                      strokeWidth="96"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  <path
                    ref={underlineMaskRef}
                    d={UNDERLINE_CENTER}
                    fill="none"
                    stroke="#fff"
                    strokeWidth="40"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g transform={`translate(${ROLE_TX} ${ROLE_TY}) scale(${ROLE_SCALE})`}>
                    {ROLE_CENTERS.map((d, index) => (
                      <path
                        key={`rm-${index}`}
                        ref={(el) => {
                          if (el) roleMaskRefs.current[index] = el;
                        }}
                        d={d}
                        fill="none"
                        stroke="#fff"
                        strokeWidth="96"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                </mask>
              </defs>

              <g mask="url(#preInkMask)">
                {NAME_RIBBONS.map((d, index) => (
                  <path key={`nr-${index}`} d={d} className="preloader-ink-ribbon" />
                ))}
                <path d={UNDERLINE_RIBBON} className="preloader-ink-ribbon" />
                <g transform={`translate(${ROLE_TX} ${ROLE_TY}) scale(${ROLE_SCALE})`}>
                  {ROLE_RIBBONS.map((d, index) => (
                    <path
                      key={`rr-${index}`}
                      d={d}
                      className="preloader-ink-ribbon preloader-ink-role"
                    />
                  ))}
                </g>
              </g>

              {NAME_CENTERS.map((d, index) => (
                <path
                  key={`nc-${index}`}
                  ref={(el) => {
                    if (el) nameCenterRefs.current[index] = el;
                  }}
                  d={d}
                  fill="none"
                  stroke="none"
                />
              ))}
              <path
                ref={underlineCenterRef}
                d={UNDERLINE_CENTER}
                fill="none"
                stroke="none"
              />
              <g transform={`translate(${ROLE_TX} ${ROLE_TY}) scale(${ROLE_SCALE})`}>
                {ROLE_CENTERS.map((d, index) => (
                  <path
                    key={`rc-${index}`}
                    ref={(el) => {
                      if (el) roleCenterRefs.current[index] = el;
                    }}
                    d={d}
                    fill="none"
                    stroke="none"
                  />
                ))}
              </g>
            </svg>

            <span ref={penRef} className="preloader-pen" aria-hidden="true">
              <span ref={penTiltRef} className="preloader-pen-tilt">
                <svg viewBox="0 0 140 760" focusable="false">
                  <defs>
                    <linearGradient id="prePenLacquer" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#070504" />
                      <stop offset="0.18" stopColor="#1a1410" />
                      <stop offset="0.38" stopColor="#4a3829" />
                      <stop offset="0.5" stopColor="#2a2018" />
                      <stop offset="0.72" stopColor="#120d09" />
                      <stop offset="0.9" stopColor="#241a13" />
                      <stop offset="1" stopColor="#050403" />
                    </linearGradient>
                    <linearGradient id="prePenGold" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#7a5f36" />
                      <stop offset="0.14" stopColor="#f6e3b4" />
                      <stop offset="0.34" stopColor="#c9a45f" />
                      <stop offset="0.52" stopColor="#8f6f3b" />
                      <stop offset="0.68" stopColor="#e8cd96" />
                      <stop offset="0.86" stopColor="#b48c4e" />
                      <stop offset="1" stopColor="#6c532c" />
                    </linearGradient>
                    <linearGradient id="prePenNib" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#fff2d2" />
                      <stop offset="0.25" stopColor="#e2c07f" />
                      <stop offset="0.5" stopColor="#b28a49" />
                      <stop offset="0.72" stopColor="#e7c98c" />
                      <stop offset="1" stopColor="#8c6a34" />
                    </linearGradient>
                    <linearGradient id="prePenNibShade" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#fff8e6" stopOpacity="0.55" />
                      <stop offset="0.45" stopColor="#fff8e6" stopOpacity="0.04" />
                      <stop offset="1" stopColor="#20150a" stopOpacity="0.24" />
                    </linearGradient>
                    <linearGradient id="prePenGrip" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#050403" />
                      <stop offset="0.3" stopColor="#2d2219" />
                      <stop offset="0.46" stopColor="#4a382a" />
                      <stop offset="0.62" stopColor="#1a130e" />
                      <stop offset="1" stopColor="#050403" />
                    </linearGradient>
                    <linearGradient id="prePenClip" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#6f5630" />
                      <stop offset="0.35" stopColor="#f4dfae" />
                      <stop offset="0.62" stopColor="#c7a15e" />
                      <stop offset="1" stopColor="#6d532c" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M70 18 C86 18 93 32 93 52 L92 478 C92 520 86 548 81 568 L59 568 C54 548 48 520 48 478 L47 52 C47 32 54 18 70 18 Z"
                    fill="url(#prePenLacquer)"
                  />
                  <path
                    d="M60 40 C58 180 58 380 61 548"
                    fill="none"
                    stroke="#fff"
                    strokeOpacity="0.16"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M78 50 C80 180 80 380 78 540"
                    fill="none"
                    stroke="#000"
                    strokeOpacity="0.35"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  <path d="M58 20 C58 12 82 12 82 20 L82 30 L58 30 Z" fill="url(#prePenGold)" />
                  <rect x="47" y="30" width="46" height="7" rx="3.5" fill="url(#prePenGold)" />

                  <path
                    d="M50 46 C42 52 40 66 40 86 L40 196 C40 212 46 222 54 220 C60 218 60 208 57 198 L56 92 C56 72 56 56 60 48 Z"
                    fill="url(#prePenClip)"
                    stroke="#3a2b17"
                    strokeWidth="1.2"
                  />
                  <circle cx="49" cy="214" r="6" fill="url(#prePenClip)" stroke="#3a2b17" strokeWidth="1.2" />

                  <rect x="46" y="470" width="48" height="8" rx="3" fill="url(#prePenGold)" />
                  <rect x="47" y="500" width="46" height="6" rx="3" fill="url(#prePenGold)" />

                  <path
                    d="M59 568 L81 568 C80 592 76 612 72 632 L68 632 C64 612 60 592 59 568 Z"
                    fill="url(#prePenGrip)"
                  />
                  <rect x="57" y="566" width="26" height="8" rx="4" fill="url(#prePenGold)" />

                  <path
                    d="M70 754 C66 732 58 698 52 662 C49 646 51 632 57 624 L83 624 C89 632 91 646 88 662 C82 698 74 732 70 754 Z"
                    fill="url(#prePenNib)"
                    stroke="#2b1f10"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M70 754 C66 732 58 698 52 662 C49 646 51 632 57 624 L83 624 C89 632 91 646 88 662 C82 698 74 732 70 754 Z"
                    fill="url(#prePenNibShade)"
                  />
                  <path d="M70 622 V682" stroke="#2a1d0d" strokeOpacity="0.5" strokeWidth="1.6" />
                  <path
                    d="M70 692 V750"
                    stroke="#22170b"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M70 690 C66 686 63 681 65 677 C67 674 70 675 70 679 C70 675 73 674 75 677 C77 681 74 686 70 690 Z"
                    fill="#0e0e0d"
                    stroke="#2a1d0d"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M56 640 C66 650 74 650 84 640"
                    fill="none"
                    stroke="#5a421f"
                    strokeOpacity="0.5"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M55 654 C64 662 76 662 85 654"
                    fill="none"
                    stroke="#fff4d8"
                    strokeOpacity="0.45"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M53 642 C59 690 65 728 70 750"
                    fill="none"
                    stroke="#fff5dd"
                    strokeOpacity="0.4"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="70" cy="751" r="3" fill="#e04f33" />
                  <circle cx="69.2" cy="749.8" r="1" fill="#ffd9c9" opacity="0.9" />
                </svg>
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
