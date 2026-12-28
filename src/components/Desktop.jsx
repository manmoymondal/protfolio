import { useState, useEffect, useRef } from "react";
import Waybar from "./Waybar";
import Workspace1 from "./Workspace1";
import Workspace2 from "./Workspace2";
import Workspace3 from "./Workspace3";

const WORKSPACE_COMPONENTS = {
  "1": Workspace1,
  "2": Workspace2,
  "3": Workspace3,
};

export default function Desktop() {
  const [current, setCurrent] = useState("1");
  const [auto, setAuto] = useState(true);
  const timerRef = useRef(null);
  const reduced = useRef(
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    if (reduced.current || !auto) return;
    timerRef.current = setInterval(() => {
      setCurrent((c) => (c === "3" ? "1" : String(Number(c) + 1)));
    }, 6000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [auto]);

  const stopAuto = () => setAuto(false);
  const show = (ws) => {
    if (["1", "2", "3"].includes(ws)) {
      setCurrent(ws);
      stopAuto();
    }
  };

  const handleKey = (e) => {
    if (e.key === "1" || e.key === "2" || e.key === "3") {
      show(e.key);
    } else if (e.key === "ArrowRight") {
      show(current === "3" ? "1" : String(Number(current) + 1));
    } else if (e.key === "ArrowLeft") {
      show(current === "1" ? "3" : String(Number(current) - 1));
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [current]);

  const WorkspaceComp = WORKSPACE_COMPONENTS[current];

  return (
    <main className="desktop" aria-label="Ricing desktop — click 1, 2, or 3 to switch workspaces">
      <Waybar activeWs={current} onSwitch={show} />

      <div className="workspaces">
        {Object.entries(WORKSPACE_COMPONENTS).map(([id, Comp]) => (
          <div
            key={id}
            className={`workspace ${current === id ? "active" : ""}`}
            data-ws={id}
          >
            <Comp />
          </div>
        ))}
      </div>
    </main>
  );
}
