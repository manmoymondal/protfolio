import { siGithub, siX } from "simple-icons";

export function BrandIcon({ name }) {
  const icon = name === "github" ? siGithub : siX;
  return (
    <svg className="link-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={icon.path} fill="currentColor" />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg
      className="link-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.2" />
      <path d="m3.8 7.2 8.2 5.8 8.2-5.8" />
    </svg>
  );
}

export function ResumeIcon() {
  return (
    <svg
      className="link-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 3.5h7.2l3.8 3.8v13.2h-11V3.5Z" />
      <path d="M13.5 3.8v3.9h3.8M9 12h6M9 15.2h6" />
    </svg>
  );
}
