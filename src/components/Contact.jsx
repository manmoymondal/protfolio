import { EMAIL } from "../data/projects";

const YEAR = new Date().getFullYear();

export default function Contact() {
  return (
    <footer id="contact" className="contact" data-section="contact">
      <div className="contact-top">
        <h2 className="contact-heading">Open a line.</h2>

        <a
          className="email-trigger"
          href={`mailto:${EMAIL}`}
          aria-label={`Email Manmoy at ${EMAIL}`}
        >
          <span>Write to me</span>
          <span className="email-action-arrow" aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="colophon">
        <span>© {YEAR} Manmoy Mondal</span>
        <span className="colophon-mid">React + Vite — hand-built, no templates</span>
        <a href="#intro">Back to top ↑</a>
      </div>
    </footer>
  );
}
