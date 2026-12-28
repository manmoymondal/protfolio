import { useState, useEffect } from "react";
import HangingWireToggle from "./HangingWireToggle";

const links = [
  { name: "Work", href: "#projects" },
  { name: "About", href: "#about" },
  { name: "Skills", href: "#skills" },
  { name: "Contact", href: "#contact" },
];

export default function Navbar({ onPaletteToggle }) {
  const [isOpen, setIsOpen] = useState(false);

  const handleKey = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      onPaletteToggle();
    }
    if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onPaletteToggle]);

  return (
    <>
      <header className="header">
        <div className="header-container">
          <a href="/" className="logo">
            MANMOY<span>MONDAL</span>
          </a>

          <nav className="nav-links" aria-label="Sections">
            {links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setIsOpen(false)}
              >
                {link.name}
              </a>
            ))}
          </nav>

          <div className="nav-right">
            <div className="accent-group" role="radiogroup" aria-label="Accent colour">
              <button
                type="button"
                role="radio"
                data-accent="r"
                aria-checked="true"
                className="accent-btn"
                title="Red accent"
              >
                <span className="sr-only">R</span>
              </button>
              <button
                type="button"
                role="radio"
                data-accent="g"
                aria-checked="false"
                className="accent-btn"
                title="Green accent"
              >
                <span className="sr-only">G</span>
              </button>
              <button
                type="button"
                role="radio"
                data-accent="b"
                aria-checked="false"
                className="accent-btn"
                title="Blue accent"
              >
                <span className="sr-only">B</span>
              </button>
            </div>

            <button
              className="cmd-btn"
              onClick={onPaletteToggle}
              aria-label="Jump to a section (⌘K)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <path d="m20 20-3.5-3.5"></path>
              </svg>
            </button>

            <button className="theme-btn" aria-label="Toggle dark mode">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2"></circle>
                <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"></path>
              </svg>
            </button>

            <HangingWireToggle />

            <button
              className="nav-toggle"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </header>

      <ul
        className={`nav-links ${isOpen ? "open" : ""}`}
        role="navigation"
        aria-label="Mobile navigation"
        hidden={!isOpen}
      >
        {links.map((link) => (
          <li key={link.name}>
            <a href={link.href} onClick={() => setIsOpen(false)}>
              {link.name}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
