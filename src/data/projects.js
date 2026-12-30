export const projects = [
  {
    id: 1,
    title: "Sentinel-IAM",
    year: "2026",
    description:
      "Self-hosted multi-tenant identity service: ES256/JWKS access tokens, rotating refresh sessions, an RBAC resource tree, passkeys/WebAuthn, TOTP step-up, scoped API keys, and a tamper-evident audit hash chain.",
    tech: ["TypeScript", "Express 5", "PostgreSQL", "Redis"],
    flow: ["Tokens", "Sessions", "RBAC", "Audit"],
    image: "/images/projects/sentinel-iam.png",
    imageAlt:
      "Schematic of Sentinel-IAM: an identity core linked to passkeys, sessions, ES256 tokens, an RBAC tree, and an audit chain",
    url: "https://github.com/manmoymondal/Sentinel-IAM",
  },
  {
    id: 2,
    title: "EduCore",
    year: "2026",
    description:
      "Full-stack learning platform with student, instructor, and admin portals — Express + Prisma REST API, JWT auth, course authoring with a revision workflow, video lessons, PDF materials, and progress tracking.",
    tech: ["JavaScript", "Express", "Prisma", "PostgreSQL"],
    flow: ["Portals", "REST API", "Progress"],
    image: "/images/projects/educore.png",
    imageAlt:
      "Schematic of EduCore: student, instructor, and admin portals with video lessons, PDF materials, and progress tracking",
    url: "https://github.com/manmoymondal/EduCore",
  },
  {
    id: 3,
    title: "Resume–JD Matcher",
    year: "2026",
    description:
      "AI-powered resume and job-description matcher: extracts structured data from both documents with Pydantic schemas, scores the match through Groq at temperature 0, and explains the reasoning.",
    tech: ["Python", "Pydantic", "Groq", "LLM"],
    flow: ["Extract", "Score", "Explain"],
    image: "/images/projects/resume-jd-matcher.png",
    imageAlt:
      "Schematic of Resume–JD Matcher: resume and job description extracted with Pydantic, scored with Groq at temperature 0, and explained",
    url: "https://github.com/manmoymondal/resume-jd-matcher",
  },
  {
    id: 4,
    title: "DevTinder (MergeMates)",
    year: "2026",
    description:
      "Stop cold-DMing strangers. Matches developers by tech stack and goals so they can build together — real-time chat with Socket.IO, Redis-backed sessions, and subscription payments.",
    tech: ["React", "Node.js", "MongoDB", "Socket.IO"],
    flow: ["Match", "Chat", "Pay"],
    image: "/images/projects/devtinder.png",
    imageAlt:
      "Schematic of DevTinder (MergeMates): two developer profiles matched by stack and goals, with real-time chat, subscriptions, and Redis sessions",
    url: "https://github.com/manmoymondal/DevTinder",
  },
  {
    id: 5,
    title: "DevTinder-Fronted",
    year: "2026",
    description:
      "The client for MergeMates — a focused matching feed, profile editor, and connection requests wired to the DevTinder API.",
    tech: ["React", "Vite", "CSS"],
    flow: ["Feed", "Profile", "Requests"],
    image: "/images/projects/devtinder-fronted.png",
    imageAlt:
      "Schematic of DevTinder-Fronted: matching feed, profile editor, and connection requests wired to the DevTinder API",
    url: "https://github.com/manmoymondal/DevTinder-Fronted",
  },
  {
    id: 6,
    title: "SGMS",
    year: "2026",
    description:
      "Student grade management system — structured records for courses, marks, and reporting, built as a clean CRUD foundation.",
    tech: ["JavaScript", "Node.js"],
    flow: ["Courses", "Marks", "Reports"],
    image: "/images/projects/sgms.png",
    imageAlt:
      "Schematic of SGMS: a gradebook for course records, marks, and reports, built on a CRUD foundation",
    url: "https://github.com/manmoymondal/SGMS",
  },
];

export const socials = [
  { label: "GITHUB", href: "https://github.com/manmoymondal" },
  { label: "X / TWITTER", href: "https://x.com/mond84888" },
  { label: "EMAIL", href: "mailto:monmoymondal46@gmail.com" },
];

export const EMAIL = "monmoymondal46@gmail.com";
export const GITHUB_USER = "manmoymondal";
