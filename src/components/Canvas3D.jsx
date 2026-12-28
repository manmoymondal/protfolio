import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

/**
 * Restrained 3D wireframe background: a perspective terrain grid, a floating
 * cube, and a vermilion icosahedron. Rendered on a 2D canvas (no WebGL).
 * Quality modes: ON (full), LOW (fewer primitives, capped DPR, ~24fps), OFF.
 */
export default function Canvas3D({ mode = "ON" }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext("2d") : null;
    if (!canvas || !ctx) return undefined;

    const light = theme === "light";
    const colors = {
      terrain: light ? "rgba(20, 20, 18, 0.075)" : "rgba(234, 230, 223, 0.055)",
      box: light ? "rgba(20, 20, 18, 0.11)" : "rgba(234, 230, 223, 0.085)",
      ico: light ? "rgba(204, 68, 41, 0.32)" : "rgba(224, 79, 51, 0.24)",
    };

    const low = mode === "LOW";

    let width = 0;
    let height = 0;
    let rafId = null;
    let lastFrameTime = 0;

    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let scrollProgress = 0;
    let smoothScroll = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function rotate3D(x, y, z, rx, ry, rz) {
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = x * cosY + z1 * sinY;
      const z2 = -x * sinY + z1 * cosY;
      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      return {
        x: x2 * cosZ - y1 * sinZ,
        y: x2 * sinZ + y1 * cosZ,
        z: z2,
      };
    }

    function projectPoint(pt, cx, cy, fov, offsetX, offsetY) {
      const depth = fov + pt.z;
      const scale = fov / Math.max(120, depth);
      return {
        x: cx + pt.x * scale + offsetX,
        y: cy + pt.y * scale + offsetY,
      };
    }

    function drawPolyhedron(vertices, edges, rx, ry, rz, size, cx, cy, fov, ox, oy, stroke, lineWidth) {
      const projected = vertices.map((v) => {
        const r = rotate3D(v[0] * size, v[1] * size, v[2] * size, rx, ry, rz);
        return projectPoint(r, cx, cy, fov, ox, oy);
      });
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      for (let i = 0; i < edges.length; i += 1) {
        const a = projected[edges[i][0]];
        const b = projected[edges[i][1]];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }

    const phi = (1 + Math.sqrt(5)) / 2;
    const icoVertices = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ];
    const icoEdges = [
      [0, 11], [0, 5], [0, 1], [0, 7], [0, 10], [1, 5], [1, 8], [1, 7],
      [2, 11], [2, 4], [2, 3], [2, 6], [2, 10], [3, 4], [3, 8], [3, 9],
      [3, 6], [4, 5], [4, 9], [4, 11], [5, 9], [6, 7], [6, 8], [6, 10],
      [7, 8], [7, 11], [8, 9], [9, 10], [10, 11], [1, 9],
    ];
    const boxVertices = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
    ];
    const boxEdges = [
      [0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    function render(timestamp) {
      const targetFps = low ? 24 : 60;
      if (lastFrameTime && timestamp - lastFrameTime < 1000 / targetFps) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = timestamp;

      const t = timestamp * 0.00022;
      smoothPointerX += (pointerX - smoothPointerX) * 0.05;
      smoothPointerY += (pointerY - smoothPointerY) * 0.05;
      smoothScroll += (scrollProgress - smoothScroll) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.68;
      const cy = height * 0.46;
      const fov = Math.max(520, Math.min(width, height) * 0.95);
      const px = smoothPointerX * 28;
      const py = smoothPointerY * 22;

      // Perspective terrain grid
      const cols = low ? 14 : 26;
      const rows = low ? 7 : 12;
      const spanX = width * 1.15;
      const spanZ = 680;
      const baseY = height * 0.34;

      ctx.strokeStyle = colors.terrain;
      ctx.lineWidth = 0.8;

      for (let r = 0; r < rows; r += 1) {
        const vNorm = r / (rows - 1);
        const zBase = (vNorm - 0.5) * spanZ;
        ctx.beginPath();
        for (let c = 0; c <= cols; c += 1) {
          const uNorm = c / cols;
          const xBase = (uNorm - 0.5) * spanX;
          const elevation =
            Math.sin(uNorm * Math.PI * 2.5 + t * 2.1 + vNorm * 1.8) * 34 +
            Math.cos(vNorm * Math.PI * 2.0 - t * 1.4) * 18;
          const pt = rotate3D(
            xBase,
            elevation,
            zBase,
            0.24 + smoothScroll * 0.25 + smoothPointerY * 0.08,
            smoothPointerX * 0.14,
            0
          );
          const proj = projectPoint(
            pt,
            width * 0.5,
            baseY + 180,
            fov * 1.1,
            px * 0.4,
            -smoothScroll * 90
          );
          if (c === 0) ctx.moveTo(proj.x, proj.y);
          else ctx.lineTo(proj.x, proj.y);
        }
        ctx.stroke();
      }

      // Floating wireframe primitives
      const baseSize = Math.min(width, height) * 0.24;

      drawPolyhedron(
        boxVertices,
        boxEdges,
        0.42 + t * 0.55 + smoothScroll * 1.1 + smoothPointerY * 0.35,
        0.65 + t * 0.85 + smoothPointerX * 0.45,
        smoothScroll * 0.3,
        baseSize * 1.18,
        cx,
        cy,
        fov,
        px,
        py - smoothScroll * 45,
        colors.box,
        0.9
      );

      drawPolyhedron(
        icoVertices,
        icoEdges,
        -t * 0.7 + smoothScroll * 1.5 - smoothPointerY * 0.4,
        t * 1.05 + smoothPointerX * 0.55,
        0.18,
        baseSize * 0.64,
        cx,
        cy,
        fov,
        px * 1.25,
        py * 1.25 - smoothScroll * 45,
        colors.ico,
        1
      );

      rafId = requestAnimationFrame(render);
    }

    const onPointerMove = (e) => {
      if (!width || !height) return;
      pointerX = (e.clientX / width) * 2 - 1;
      pointerY = (e.clientY / height) * 2 - 1;
    };

    const onScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const onResize = () => resize();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    resize();
    onScroll();

    if (mode !== "OFF") {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [mode, theme]);

  return <canvas ref={canvasRef} className="bg-3d-canvas" aria-hidden="true" />;
}
