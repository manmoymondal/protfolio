import { EMAIL } from "../data/projects";
import { MailIcon, ResumeIcon } from "./LinkIcons";

const YEAR = new Date().getFullYear();

export default function Contact() {
  return (
    <footer id="contact" className="contact" data-section="contact">
      <div className="contact-top">
        <h2 className="contact-heading">
          Let&apos;s collaborate.
        </h2>

        <p className="contact-lead">
          Want to connect or build something together? Send me an email — open
          to internships, freelance work, and good projects.
        </p>

        <a
          className="email-trigger"
          href={`mailto:${EMAIL}`}
          aria-label={`Email Manmoy at ${EMAIL}`}
        >
          <MailIcon />
          <span>{EMAIL}</span>
          <span className="email-action-arrow" aria-hidden="true">↗</span>
        </a>

        <div className="contact-actions">
          <a
            className="contact-cv"
            href="/Manmoy-Mondal-CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ResumeIcon />
            View Resume
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <div className="colophon">
        <span>© {YEAR} Manmoy Mondal</span>
      </div>
    </footer>
  );
}
