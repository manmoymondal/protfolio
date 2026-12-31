import { useEffect, useRef } from "react";

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, select, summary, label, [role="button"], .pt-row, .plate-media, .ask-toggle, .sound-prompt';

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function parseColor(value, fallback) {
  const match = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return fallback;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

export default function EmberCursor({ enabled = true }) {
  const ringRef = useRef(null);
  const arrowRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return undefined;

    const root = document.documentElement;
    const ring = ringRef.current;
    const arrow = arrowRef.current;
    const canvas = canvasRef.current;
    if (!ring || !arrow || !canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    root.classList.add("has-ember-cursor");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;
    let light = root.classList.contains("theme-light");
    let accent = light ? [204, 68, 41] : [224, 79, 51];

    const pointer = { x: width / 2, y: height / 2, active: false };
    const arrowPos = { x: pointer.x, y: pointer.y };
    const ringPos = { x: pointer.x, y: pointer.y };
    let prevX = pointer.x;
    let prevY = pointer.y;
    let ringScale = 1;
    let pressed = false;
    let hovered = false;
    let lastEmit = 0;
    let rafId = 0;
    let disposed = false;

    /** @type {{x:number,y:number,vx:number,vy:number,life:number,age:number,size:number,alpha:number}[]} */
    const particles = [];
    /** @type {{x:number,y:number,age:number,life:number}[]} */
    const ripples = [];

    const syncTheme = () => {
      light = root.classList.contains("theme-light");
      const raw = getComputedStyle(root).getPropertyValue("--accent");
      accent = parseColor(raw, light ? [204, 68, 41] : [224, 79, 51]);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnEmber = (x, y, dx, dy, strength = 1) => {
      const angle = Math.random() * Math.PI * 2;
      const drift = Math.random() * 0.35;
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: -dx * 0.07 + Math.cos(angle) * drift * 0.5,
        vy: -dy * 0.07 - 0.12 - Math.sin(angle) * drift * 0.4,
        life: 520 + Math.random() * 520,
        age: 0,
        size: (1.1 + Math.random() * 2.1) * strength,
        alpha: 0.28 + Math.random() * 0.3,
      });
      if (particles.length > 64) particles.splice(0, particles.length - 64);
    };

    const render = () => {
      rafId = 0;
      if (disposed) return;

      const arrowEase = 0.84;
      const ringEase = 0.15;
      arrowPos.x += (pointer.x - arrowPos.x) * arrowEase;
      arrowPos.y += (pointer.y - arrowPos.y) * arrowEase;
      ringPos.x += (pointer.x - ringPos.x) * ringEase;
      ringPos.y += (pointer.y - ringPos.y) * ringEase;

      const desiredScale = (hovered ? 1.35 : 1) * (pressed ? 0.86 : 1);
      ringScale += (desiredScale - ringScale) * 0.2;

      arrow.style.transform = `translate3d(${arrowPos.x.toFixed(2)}px, ${arrowPos.y.toFixed(2)}px, 0)`;
      ring.style.transform = `translate3d(${ringPos.x.toFixed(2)}px, ${ringPos.y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;

      // Canvas ember trail + click ripples
      ctx.clearRect(0, 0, width, height);

      const [r, g, b] = accent;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.age += 16.7;
        const t = p.age / p.life;
        if (t >= 1) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.vy += 0.008;

        const fade = Math.pow(1 - t, 1.7);
        const radius = p.size * (1 - t * 0.55);
        const alpha = p.alpha * fade;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * (light ? 0.5 : 0.2)})`;
        ctx.arc(p.x, p.y, radius * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        rp.age += 16.7;
        const t = rp.age / rp.life;
        if (t >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const progress = easeOut(t);
        const radius = 10 + progress * 42;
        const alpha = (1 - t) * (light ? 0.42 : 0.55);
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      const moving =
        Math.hypot(pointer.x - ringPos.x, pointer.y - ringPos.y) > 0.12 ||
        Math.hypot(pointer.x - arrowPos.x, pointer.y - arrowPos.y) > 0.12 ||
        Math.abs(desiredScale - ringScale) > 0.003;

      if (moving || particles.length || ripples.length) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const ensureLoop = () => {
      if (!rafId && !disposed) rafId = window.requestAnimationFrame(render);
    };

    const onMove = (e) => {
      const now = performance.now();
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      const dist = Math.hypot(dx, dy);

      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!pointer.active) {
        pointer.active = true;
        arrowPos.x = pointer.x;
        arrowPos.y = pointer.y;
        ringPos.x = pointer.x;
        ringPos.y = pointer.y;
        root.classList.add("ember-cursor-active");
      }

      if (now - lastEmit > 14 && dist > 1.5) {
        const count = dist > 26 ? 2 : 1;
        for (let i = 0; i < count; i += 1) {
          spawnEmber(e.clientX, e.clientY, dx, dy);
        }
        lastEmit = now;
      }

      prevX = e.clientX;
      prevY = e.clientY;
      ensureLoop();
    };

    const onOver = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      hovered = Boolean(target && target.closest(INTERACTIVE_SELECTOR));
      ring.classList.toggle("is-hover", hovered);
      arrow.classList.toggle("is-hover", hovered);
      ensureLoop();
    };

    const onDown = (e) => {
      pressed = true;
      arrow.classList.add("is-pressed");
      ripples.push({ x: e.clientX, y: e.clientY, age: 0, life: 620 });
      for (let i = 0; i < 4; i += 1) {
        spawnEmber(e.clientX, e.clientY, 0, 0, 0.9);
      }
      ensureLoop();
    };

    const onUp = () => {
      pressed = false;
      arrow.classList.remove("is-pressed");
      ensureLoop();
    };

    const onLeaveWindow = () => {
      pointer.active = false;
      root.classList.remove("ember-cursor-active");
      hovered = false;
      pressed = false;
      ring.classList.remove("is-hover");
      arrow.classList.remove("is-hover", "is-pressed");
    };

    const onEnterWindow = () => {
      pointer.active = true;
      root.classList.add("ember-cursor-active");
    };

    syncTheme();
    resize();
    ensureLoop();

    const themeObserver = new MutationObserver(() => {
      syncTheme();
      ensureLoop();
    });
    themeObserver.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    root.addEventListener("mouseleave", onLeaveWindow);
    root.addEventListener("mouseenter", onEnterWindow);
    window.addEventListener("blur", onLeaveWindow);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      root.classList.remove("has-ember-cursor", "ember-cursor-active");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerover", onOver);
      root.removeEventListener("mouseleave", onLeaveWindow);
      root.removeEventListener("mouseenter", onEnterWindow);
      window.removeEventListener("blur", onLeaveWindow);
    };
  }, [enabled]);

  return (
    <>
      <canvas ref={canvasRef} className="ember-trail" aria-hidden="true" />
      <div ref={ringRef} className="ember-cursor ember-cursor-ring" aria-hidden="true" />
      <div ref={arrowRef} className="ember-cursor ember-cursor-arrow" aria-hidden="true">
        <svg viewBox="0 0 70 106" focusable="false">
          <path
            className="ember-arrow-halo"
            d="M12 27C9 20 18 12 29 9C43 5 58 10 63 23C67 34 60 45 49 48C40 51 27 51 25 43C24 36 34 32 42 37C49 42 49 53 53 64C57 75 50 85 40 90C35 92 31 94 27 95M29 72C28 80 27 88 27 95C38 94 49 97 59 102"
          />
          <path
            className="ember-arrow-line"
            d="M12 27C9 20 18 12 29 9C43 5 58 10 63 23C67 34 60 45 49 48C40 51 27 51 25 43C24 36 34 32 42 37C49 42 49 53 53 64C57 75 50 85 40 90C35 92 31 94 27 95M29 72C28 80 27 88 27 95C38 94 49 97 59 102"
          />
        </svg>
      </div>
    </>
  );
}
