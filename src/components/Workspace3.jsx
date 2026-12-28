import { projects } from "../data/projects";

export default function Workspace3() {
  return (
    <section className="workspace-content">
      <div className="w3-header">
        <h3>projects</h3>
      </div>
      <div className="projects-grid">
        {projects.map((proj) => (
          <article key={proj.id} className="project-card">
            <div className="project-title">{proj.title}</div>
            <div className="project-desc">{proj.description}</div>
            <div className="project-tech">
              {proj.tech.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <a href={proj.url} target="_blank" rel="noopener noreferrer" className="project-link">
              open repo ↗
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
