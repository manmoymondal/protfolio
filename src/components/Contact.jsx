import { EMAIL } from "../data/projects";
import { MailIcon } from "./LinkIcons";

const YEAR = new Date().getFullYear();

export default function Contact() {
  return (
    <footer id="contact" className="contact" data-section="contact">
      <div className="contact-top">
        <h2 className="contact-heading" data-reveal>
          Let&apos;s collaborate.
        </h2>

        <p
          className="contact-lead"
          data-reveal
          style={{ "--reveal-delay": "70ms" }}
        >
          Want to connect or build something together? Send me an email — open
          to internships, freelance work, and good projects.
        </p>

        <a
          className="email-trigger"
          href={`mailto:${EMAIL}`}
          aria-label={`Email Manmoy at ${EMAIL}`}
          data-reveal
          style={{ "--reveal-delay": "130ms" }}
        >
          <MailIcon />
          <span>{EMAIL}</span>
          <span className="email-action-arrow" aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="colophon">
        <span>© {YEAR} Manmoy Mondal</span>
      </div>
    </footer>
  );
}
