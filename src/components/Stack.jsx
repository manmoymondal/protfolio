import {
  siC,
  siCss,
  siDocker,
  siExpress,
  siGit,
  siGithub,
  siHtml5,
  siJavascript,
  siJsonwebtokens,
  siLangchain,
  siLanggraph,
  siLinux,
  siMongodb,
  siMongoose,
  siNeon,
  siNeovim,
  siNodedotjs,
  siPostgresql,
  siPrisma,
  siPython,
  siRazorpay,
  siRedis,
  siResend,
  siSocketdotio,
  siWebauthn,
} from "simple-icons";

const brandIcons = {
  C: siC,
  JavaScript: siJavascript,
  Python: siPython,
  "Node.js": siNodedotjs,
  Express: siExpress,
  Prisma: siPrisma,
  PostgreSQL: siPostgresql,
  MongoDB: siMongodb,
  Mongoose: siMongoose,
  Neon: siNeon,
  JWT: siJsonwebtokens,
  WebAuthn: siWebauthn,
  Docker: siDocker,
  Redis: siRedis,
  Linux: siLinux,
  Git: siGit,
  GitHub: siGithub,
  Neovim: siNeovim,
  LangGraph: siLanggraph,
  LangChain: siLangchain,
  "HTML / CSS": [siHtml5, siCss],
  "Socket.IO": siSocketdotio,
  Resend: siResend,
  Razorpay: siRazorpay,
};

const columns = [
  {
    title: "Languages",
    skills: ["C", "JavaScript", "Python", "SQL"],
  },
  {
    title: "Backend & Data",
    skills: [
      "Node.js",
      "Express",
      "Prisma",
      "PostgreSQL",
      "MongoDB",
      "Mongoose",
      "Neon",
    ],
  },
  {
    title: "Identity & Auth",
    skills: ["JWT", "RBAC", "WebAuthn"],
  },
  {
    title: "Infrastructure & Environment",
    skills: ["Docker", "Redis", "Linux", "Git", "GitHub", "Neovim"],
  },
  {
    title: "AI Engineering",
    skills: [
      "RAG",
      "LLM API calls",
      "LangGraph",
      "LangChain",
      "AI agents",
      "Prompt engineering",
      "Groq API",
    ],
  },
  {
    title: "Web & Integrations",
    skills: ["HTML / CSS", "REST APIs", "Socket.IO", "Resend", "Razorpay"],
  },
];

function BrandIcon({ icon }) {
  return (
    <svg className="stack-brand-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={icon.path} />
    </svg>
  );
}

function ConceptIcon({ skill }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  switch (skill) {
    case "SQL":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
        </svg>
      );
    case "RBAC":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <path d="m12 3 8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z" />
          <circle cx="12" cy="10" r="2" />
          <path d="M8.5 16c.8-1.4 2-2 3.5-2s2.7.6 3.5 2" />
        </svg>
      );
    case "RAG":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <path d="M5 3.5h9l5 5V15M14 3.5v5h5M8 12h4M8 15h3" />
          <circle cx="15.5" cy="16" r="3.5" />
          <path d="m18.1 18.6 2.4 2.4" />
        </svg>
      );
    case "LLM API calls":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <path d="M4 5.5h16v11H11l-5 3v-3H4v-11Z" />
          <circle cx="9" cy="11" r=".65" fill="currentColor" stroke="none" />
          <circle cx="12" cy="11" r=".65" fill="currentColor" stroke="none" />
          <circle cx="15" cy="11" r=".65" fill="currentColor" stroke="none" />
        </svg>
      );
    case "AI agents":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <circle cx="12" cy="5" r="2" />
          <circle cx="6" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
          <path d="M12 7v4M12 11 6 16M12 11l6 5" />
        </svg>
      );
    case "Prompt engineering":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
          <path d="m8 10 2 2-2 2m4 0h4" />
        </svg>
      );
    case "REST APIs":
      return (
        <svg className="stack-concept-icon" viewBox="0 0 24 24" {...common}>
          <path d="M8 5H6a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2h2m8-14h2a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2h-2" />
        </svg>
      );
    default:
      return null;
  }
}

function SkillIcon({ skill }) {
  if (skill === "Groq API") {
    return <img className="stack-groq-icon" src="/icons/groq-logo.svg" alt="" />;
  }

  const icon = brandIcons[skill];
  if (Array.isArray(icon)) {
    return (
      <span className="stack-skill-logos" aria-hidden="true">
        {icon.map((mark) => (
          <BrandIcon key={mark.slug} icon={mark} />
        ))}
      </span>
    );
  }

  if (icon) return <BrandIcon icon={icon} />;
  return <ConceptIcon skill={skill} />;
}

export default function Stack() {
  return (
    <section id="stack" className="section" data-section="stack">
      <div className="editorial-section-head" data-reveal>
        <h2 className="editorial-section-title">Tech Stack</h2>
      </div>

      <div className="stack-grid">
        {columns.map((col, i) => (
          <article
            key={col.title}
            className="stack-col"
            data-reveal
            style={{ "--reveal-delay": `${i * 55}ms` }}
          >
            <div className="stack-col-head">
              <h3 className="stack-col-title">{col.title}</h3>
              <span className="stack-col-rule" aria-hidden="true" />
            </div>
            <ul className="stack-tree">
              {col.skills.map((skill) => (
                <li key={skill}>
                  <span className={`stack-skill-mark${skill === "Groq API" ? " is-wordmark" : ""}`} aria-hidden="true">
                    <SkillIcon skill={skill} />
                  </span>
                  <span className="stack-skill-name">{skill}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
