import { EMAIL, socials } from "../data/projects";

const profiles = socials.filter((social) => social.label !== "EMAIL");

export default function Intro({ onCopyEmail }) {
  return (
    <section id="intro" className="intro" data-section="intro">
      <div className="intro-body">
        <div className="intro-copy">
          <h1 className="hero-name">
            <span>Manmoy</span>
            <span>Mondal</span>
          </h1>

          <div className="hero-discipline-block">
            <p className="hero-discipline">
              <span className="dash" aria-hidden="true">—</span>
              Backend &amp; AI Agent Developer
            </p>

            <span className="hero-divider" aria-hidden="true" />
          </div>

          <p className="intro-bio">
            I build <span className="bio-hl">backend systems</span>,{" "}
            <span className="bio-hl">AI agent platforms</span>, and full-stack
            web applications — identity, auth, and the quiet infrastructure
            behind products people rely on. Sharp, honest engineering, built to
            last.
          </p>
        </div>

        <aside className="intro-details" aria-label="Contact and availability">
          <figure className="hero-art">
            <img
              src="/images/manmoy-portrait-clean.png"
              alt="Monochrome stipple portrait illustration"
              width="864"
              height="970"
            />
          </figure>
          <button
            type="button"
            className="hero-email"
            onClick={onCopyEmail}
            aria-label={`Copy email address ${EMAIL}`}
          >
            <span className="label">Email</span>
            <span className="hero-email-row">
              <span className="hero-email-address">{EMAIL}</span>
              <span className="email-copy-tag">Copy</span>
            </span>
          </button>

          <div className="hero-detail">
            <span className="label">Status</span>
            <span className="hero-detail-value">
              <span className="meta-dot" aria-hidden="true" />
              Open to internships &amp; freelance
            </span>
          </div>

          <div className="hero-detail">
            <span className="label">Location</span>
            <span className="hero-detail-value">
              Kolkata, West Bengal <span className="hero-timezone">(UTC+5:30)</span>
            </span>
          </div>

          <div className="hero-detail hero-socials">
            <span className="label">Social</span>
            <div className="hero-social-links">
              {profiles.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {social.label === "X / TWITTER" ? "X / Twitter" : "GitHub"}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
