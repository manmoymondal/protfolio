import { useEffect, useRef, useState } from "react";

const MIN_SHOW_MS = 1250;
const MAX_LOAD_WAIT_MS = 1400;
const EXIT_MS = 800;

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

export default function Preloader() {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? "done" : "intro"));
  const [progress, setProgress] = useState(0);
  const reducedRef = useRef(phase === "done");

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

  if (phase === "done") return null;

  return (
    <div
      className={`preloader${phase === "leaving" ? " is-leaving" : ""}`}
      aria-hidden="true"
    >
      <div className="preloader-top">
        <span>Manmoy Mondal — Portfolio</span>
        <span className="preloader-status">
          <span className="preloader-dot" />
          <span>Loading</span>
          <span className="preloader-percent">
            0x{Math.round((progress / 100) * 255).toString(16).toUpperCase().padStart(2, "0")}
          </span>
        </span>
      </div>

      <div className="preloader-center">
        <p className="preloader-name">
          <span className="preloader-name-line">
            <span>Manmoy</span>
          </span>
          <span className="preloader-name-line">
            <span>Mondal</span>
          </span>
        </p>
        <p className="preloader-role">— Backend &amp; AI Agent Developer</p>
      </div>

      <div className="preloader-track">
        <span className="preloader-bar" />
      </div>
    </div>
  );
}
