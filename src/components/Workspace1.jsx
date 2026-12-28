import { socials } from "../data/projects";

export default function Workspace1() {
  return (
    <section className="workspace-content">
      <div className="w1-header">
        <div className="w1-name">Manmoy Mondal</div>
        <div className="w1-title">Backend Developer &amp; AI Agent Developer</div>
        <div className="w1-status">
          <span className="status-dot"></span>
          <span>available for work</span>
        </div>
      </div>

      <div className="fastfetch">
        <div className="avatar-box">
          <div className="avatar-glow" />
          👨‍💻
        </div>
        <div className="ff-info">
          <div className="ff-line">
            <span className="ff-label">os</span>
            <span className="ff-value">Arch Linux (Hyprland)</span>
          </div>
          <div className="ff-line">
            <span className="ff-label">wm</span>
            <span className="ff-value">hyprland</span>
          </div>
          <div className="ff-line">
            <span className="ff-label">shell</span>
            <span className="ff-value">zsh</span>
          </div>
          <div className="ff-line">
            <span className="ff-label">terminal</span>
            <span className="ff-value">kitty</span>
          </div>
          <div className="ff-line">
            <span className="ff-label">editor</span>
            <span className="ff-value">neovim</span>
          </div>
          <div className="ff-line">
            <span className="ff-label">uptime</span>
            <span className="ff-value">2 days, 5 hrs</span>
          </div>
        </div>
      </div>

      <div className="contact-stack">
        {socials.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="contact-item">
            <span className="contact-icon">{s.icon}</span>
            <span>{s.label}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
