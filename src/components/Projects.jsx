import { useEffect, useMemo, useState } from "react";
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

  // Warm the preview plate images once the preloader leaves so hover switches instantly.
  useEffect(() => {
    let timerId;

    const preload = () => {
      projects.forEach((project) => {
        const img = new Image();
        img.decoding = "async";
        img.src = project.image;
      });
    };

    if (window.__manmoyPreloaderDone) {
      preload();
    } else {
      window.addEventListener("portfolio:ready", preload, { once: true });
      timerId = window.setTimeout(preload, 2600);
    }

    return () => {
      window.removeEventListener("portfolio:ready", preload);
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);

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

  const handlePlatePointerMove = (event) => {
    if (event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    event.currentTarget.style.setProperty("--plate-x", `${(x * 100).toFixed(1)}%`);
    event.currentTarget.style.setProperty("--plate-y", `${(y * 100).toFixed(1)}%`);
    event.currentTarget.style.setProperty(
      "--plate-tx",
      `${((x - 0.5) * -10).toFixed(2)}px`
    );
    event.currentTarget.style.setProperty(
      "--plate-ty",
      `${((y - 0.5) * -8).toFixed(2)}px`
    );
  };

  const handlePlatePointerLeave = (event) => {
    const el = event.currentTarget;
    el.style.setProperty("--plate-x", "50%");
    el.style.setProperty("--plate-y", "50%");
    el.style.setProperty("--plate-tx", "0px");
    el.style.setProperty("--plate-ty", "0px");
  };

  return (
    <section id="projects" className="section" data-section="projects">
      <div className="editorial-section-head" data-reveal>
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
                id={`project-${proj.id}`}
                className={`pt-row${isActive ? " is-active" : ""}`}
                data-reveal
                style={{ "--reveal-delay": `${i * 45}ms` }}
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
          <div className="preview-plate">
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
              className="plate-frame"
              href={active.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${active.title} on GitHub`}
            >
              <span
                className="plate-media"
                key={`media-${active.id}`}
                onPointerMove={handlePlatePointerMove}
                onPointerLeave={handlePlatePointerLeave}
              >
                <img
                  className="plate-image"
                  src={active.image}
                  alt={active.imageAlt}
                  width="1200"
                  height="600"
                />
              </span>
              <span className="plate-frame-inner" key={`inner-${active.id}`}>
                <span className="plate-switch-rule" aria-hidden="true" />
                {active.flow?.length ? (
                  <span className="plate-flow" aria-hidden="true">
                    {active.flow.map((step) => (
                      <span key={step} className="plate-flow-step">
                        {step}
                      </span>
                    ))}
                  </span>
                ) : null}

                <span className="plate-frame-foot">
                  <span className="plate-name">{active.title}</span>
                  <span className="plate-open">View repo ↗</span>
                </span>
              </span>
            </a>

            <div className="plate-body" key={`body-${active.id}`}>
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

      <article
        className="case-study"
        id="case-study"
        aria-labelledby="case-study-title"
        data-reveal
      >
        <div className="case-study-head">
          <span className="label">Case study — {projects[0].title}</span>
        </div>

        <div className="case-study-body">
          <div className="case-study-lead">
            <h3 className="case-study-title" id="case-study-title">
              Identity, sessions, and authorization in one auditable service.
            </h3>
            <p>
              Sentinel-IAM is a self-hosted, multi-tenant identity service. It keeps
              access tokens, rotating sessions, role-based access, passkeys, step-up
              verification, API keys, and audit evidence in one backend — instead
              of stitching separate auth pieces across products.
            </p>
            <div className="case-study-actions">
              <a
                className="case-study-link"
                href={projects[0].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open repository <span aria-hidden="true">↗</span>
              </a>
              <a className="case-study-link case-study-link-muted" href="#project-1">
                Project row <span aria-hidden="true">↑</span>
              </a>
            </div>
          </div>

          <ol className="case-study-points">
            <li className="case-study-point">
              <span className="label">01 — Access &amp; sessions</span>
              <p>ES256/JWKS access tokens with rotating refresh sessions.</p>
            </li>
            <li className="case-study-point">
              <span className="label">02 — Authorization</span>
              <p>An RBAC resource tree with scoped API keys.</p>
            </li>
            <li className="case-study-point">
              <span className="label">03 — Credentials</span>
              <p>Passkeys/WebAuthn sign-in and TOTP step-up.</p>
            </li>
            <li className="case-study-point">
              <span className="label">04 — Audit trail</span>
              <p>A tamper-evident audit hash chain.</p>
            </li>
          </ol>
        </div>

        <div className="case-study-foot">
          <span className="plate-stack">{projects[0].tech.join(" · ")}</span>
          <span className="label">Self-hosted · Multi-tenant</span>
        </div>
      </article>
    </section>
  );
}
