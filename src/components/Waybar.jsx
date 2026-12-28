import { useState, useEffect } from "react";
import { socials } from "../data/projects";

const WORKSPACES = [
  { id: "1", label: "interface" },
  { id: "2", label: "tech stack" },
  { id: "3", label: "projects" },
];

export default function Waybar({ activeWs, onSwitch }) {
  const [time, setTime] = useState(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));

  useEffect(() => {
    const t = setInterval(() => setTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <nav className="waybar" aria-label="Waybar workspace switcher">
      <div className="waybar-left">
        <div className="wspill">
          {WORKSPACES.map((ws) => (
            <button
              key={ws.id}
              className={`ws ${activeWs === ws.id ? "active" : ""}`}
              data-ws={ws.id}
              onClick={() => onSwitch(ws.id)}
              aria-label={`Workspace {ws.id} — ${ws.label}`}
            >
              {ws.id}
            </button>
          ))}
          <span className="sep">·</span>
        </div>
      </div>
      <div className="waybar-title">manmoymondal @ desktop</div>
      <div className="waybar-right">
        <span className="dot"></span>
        <span>{time}</span>
      </div>
    </nav>
  );
}
