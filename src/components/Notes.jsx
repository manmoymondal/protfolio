import { useState } from "react";

const notes = [
  {
    date: "2026.11.15",
    title: "RBAC resource tree design",
    context: "Needed fine-grained permissions across tenants.",
    tradeOff:
      "Global roles vs. per-resource ACLs — chose a resource tree for flexibility without giving up caching.",
    outcome: "RBAC resource tree with cached permission checks.",
  },
  {
    date: "2026.10.22",
    title: "WebAuthn passkey flow",
    context: "Users wanted passwordless login.",
    tradeOff:
      "Magic links vs. passkeys/WebAuthn — chose WebAuthn for phishing resistance.",
    outcome: "Passkeys/WebAuthn integrated with fallback TOTP step-up.",
  },
  {
    date: "2026.09.30",
    title: "JWT rotating refresh sessions",
    context: "Auth sessions were expiring too quickly.",
    tradeOff:
      "Long-lived tokens vs. rotating refresh — chose rotation with revocation for safety.",
    outcome:
      "ES256/JWKS with rotating refresh sessions and a revocation list.",
  },
];

const fields = [
  { key: "context", label: "Context" },
  { key: "tradeOff", label: "Trade-off" },
  { key: "outcome", label: "Outcome" },
];

export default function Notes() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="notes" className="section" data-section="notes">
      <div className="section-head">
        <span className="sh-num">05</span>
        <h2 className="sh-title">Practice / Notes</h2>
        <span className="sh-meta">ADR / Log</span>
      </div>

      <div className="notes-wrap">
        <div className="notes-intro">
          <h3 className="notes-heading">Field Notes</h3>
          <p className="label">Writing, DSA &amp; architecture decisions</p>
          <p className="label">03 entries — 2026</p>
        </div>

        <div className="notes-accordion">
          {notes.map((note, i) => {
            const isOpen = openIndex === i;
            return (
              <article key={note.date} className={`acc-item${isOpen ? " is-open" : ""}`}>
                <button
                  type="button"
                  className="acc-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`note-panel-${i}`}
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                >
                  <span className="acc-date">{note.date}</span>
                  <span className="acc-title">{note.title}</span>
                  <span className="acc-icon" aria-hidden="true">
                    +
                  </span>
                </button>

                <div
                  id={`note-panel-${i}`}
                  className="acc-panel"
                  role="region"
                  aria-hidden={!isOpen}
                >
                  <div className="acc-panel-inner">
                    <div className="adr-grid">
                      {fields.map((field) => (
                        <div key={field.key} className="adr-cell">
                          <span className="label">{field.label}</span>
                          <p className="adr-text">{note[field.key]}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
