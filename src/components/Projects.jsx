import { useMemo, useState } from "react";
import { projects } from "../data/projects";
import { liveSyncInfo, useGithubRepos } from "../hooks/useGithub";

const pad = (n) => String(n).padStart(2, "0");
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatRepoDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const monthDay = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return date.getFullYear() === new Date().getFullYear()
    ? monthDay
    : `${monthDay}, ${date.getFullYear()}`;
}

export default function Projects() {
  const [activeIndex, setActiveIndex] = useState(0);
  const { repos, syncedAt, status } = useGithubRepos();

  const liveProjects = useMemo(
    () =>
      projects.map((project) => {
        const repoName = project.url.split("/").filter(Boolean).pop()?.toLowerCase();
        const repo = repoName ? repos?.[repoName] : null;
        if (!repo) return project;

        const createdYear = repo.createdAt
          ? new Date(repo.createdAt).getFullYear()
          : null;

        return {
          ...project,
          url: repo.htmlUrl || project.url,
          year: createdYear ? String(createdYear) : project.year,
          description: project.description || repo.description,
          stars: repo.stars,
          forks: repo.forks,
          language: repo.language,
          pushedAt: repo.pushedAt,
        };
      }),
    [repos]
  );

  const active = liveProjects[activeIndex] ?? projects[activeIndex];
  const sync = liveSyncInfo(status, syncedAt);

  return (
    <section id="projects" className="section" data-section="projects">
      <div className="editorial-section-head">
        <h2 className="editorial-section-title">Projects</h2>
      </div>

      <div className="projects-wrap">
        <div className="projects-table" aria-label="Project ledger">
          <div className="pt-head" aria-hidden="true">
            <span className="label">No.</span>
            <span className="label">Project Title</span>
            <span className="label pt-stack">Stack</span>
            <span className="label">GitHub repo</span>
          </div>

          {liveProjects.map((proj, i) => {
            const isActive = i === activeIndex;
            return (
              <div
                key={proj.id}
                className={`pt-row${isActive ? " is-active" : ""}`}
                onMouseEnter={() => setActiveIndex(i)}
                onFocusCapture={() => setActiveIndex(i)}
              >
                <span className="pt-no">{pad(i + 1)}</span>
                <button
                  type="button"
                  className="pt-title"
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(i)}
                >
                  {proj.title}
                  <span className="pt-go" aria-hidden="true">
                    ↗
                  </span>
                </button>
                <span className="pt-stack">{proj.tech.join(" · ")}</span>
                <a
                  className="pt-repo"
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${proj.title} GitHub repository`}
                >
                  <span>Open</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            );
          })}
        </div>

        <aside className="plate-col" aria-label="Selected project preview plate">
          <div className="preview-plate" key={active.id}>
            <div className="plate-head">
              <span className="label">Plate {pad(activeIndex + 1)}</span>
              <span className="plate-head-right">
                <span
                  className="live-tag"
                  data-state={sync.state}
                  title="Repository data refreshes live from GitHub"
                >
                  <span className="live-dot" aria-hidden="true" />
                  {sync.label}
                </span>
                <span className="label">{active.year}</span>
              </span>
            </div>

            <a
              className="plate-frame hatch"
              href={active.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${active.title} on GitHub`}
            >
              <span className="plate-frame-inner">
                <span className="plate-index" aria-hidden="true">
                  {pad(activeIndex + 1)}
                </span>
                <span className="plate-frame-foot">
                  <span className="plate-name">{active.title}</span>
                  <span className="plate-open">View repo ↗</span>
                </span>
              </span>
            </a>

            <div className="plate-body">
              <span className="label">Summary</span>
              <p className="plate-summary">{active.description}</p>

              {active.stars !== undefined && (
                <dl className="plate-repo-meta" aria-label="Live GitHub repo stats">
                  <div>
                    <dt className="label">Stars</dt>
                    <dd>{active.stars}</dd>
                  </div>
                  <div>
                    <dt className="label">Forks</dt>
                    <dd>{active.forks}</dd>
                  </div>
                  <div>
                    <dt className="label">Language</dt>
                    <dd>{active.language || "—"}</dd>
                  </div>
                  <div>
                    <dt className="label">Last push</dt>
                    <dd>{formatRepoDate(active.pushedAt)}</dd>
                  </div>
                </dl>
              )}

              <div className="plate-foot">
                <span className="plate-stack">{active.tech.join(" · ")}</span>
                <a
                  className="plate-link"
                  href={active.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Repo ↗
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
