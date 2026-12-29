import { useEffect } from "react";
import { EMAIL, projects, socials } from "../data/projects";
import { PROFILE } from "../data/profile";
import { stackColumns } from "../data/stack";

export default function ResumePage() {
  useEffect(() => {
    const previous = document.title;
    document.title = `${PROFILE.name} — Résumé`;
    return () => {
      document.title = previous;
    };
  }, []);

  const profiles = socials.filter((social) => social.label !== "EMAIL");

  return (
    <main className="resume-page">
      <div className="resume-bar">
        <a className="resume-back" href="/">
          <span aria-hidden="true">←</span> Portfolio
        </a>
        <button
          type="button"
          className="resume-print"
          onClick={() => window.print()}
        >
          Print / Save PDF
        </button>
      </div>

      <article className="resume-sheet">
        <header className="resume-head">
          <div>
            <h1>{PROFILE.name}</h1>
            <p className="resume-role">{PROFILE.role}</p>
          </div>
          <div className="resume-contact">
            <span>
              {PROFILE.location} ({PROFILE.timezone})
            </span>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <div className="resume-links">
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
        </header>

        <section className="resume-section">
          <h2>Profile</h2>
          <p className="resume-bio">{PROFILE.bio}</p>
          <p className="resume-status">
            <span className="meta-dot" aria-hidden="true" />
            {PROFILE.status}
          </p>
        </section>

        <section className="resume-section">
          <h2>Tech Stack</h2>
          <dl className="resume-stack">
            {stackColumns.map((column) => (
              <div key={column.title} className="resume-stack-row">
                <dt>{column.title}</dt>
                <dd>{column.skills.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="resume-section">
          <h2>Projects</h2>
          <div className="resume-projects">
            {projects.map((project) => (
              <article key={project.id} className="resume-project">
                <div className="resume-project-head">
                  <h3>{project.title}</h3>
                  <span>{project.year}</span>
                </div>
                <p>{project.description}</p>
                <p className="resume-project-tech">
                  {project.tech.join(" · ")}
                </p>
                <a
                  className="resume-project-link"
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.url.replace(/^https?:\/\//, "")}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </article>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
