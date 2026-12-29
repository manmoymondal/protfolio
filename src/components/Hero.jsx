import { socials } from "../data/projects";

export default function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero-content">
        <span className="hero-eyebrow">Backend &amp; AI Agent Developer · Bengaluru</span>
        <h1 className="hero-title">Manmoy Mondal</h1>
        <p className="hero-role">
          I build backend systems, AI agent platforms, and full-stack web
          applications. Currently working on Sentinel-IAM, EduCore, and DevTinder.
        </p>
        <div className="hero-actions">
          <a href="mailto:monmoymondal46@gmail.com" className="btn btn-primary">
            Mail
          </a>
          <a href="/Manmoy-Mondal-CV.pdf" target="_blank" rel="noopener noreferrer" className="btn btn-outline">
            Resume
          </a>
          {socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-icon"
              aria-label={s.label}
            >
              <span className="link-icon">{s.icon}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
