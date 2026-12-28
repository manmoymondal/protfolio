export default function Skills() {
  const categories = [
    {
      title: "Languages",
      items: ["JavaScript", "TypeScript", "Python", "SQL", "Bash"],
    },
    {
      title: "Backend",
      items: ["Node.js", "Express", "Prisma", "PostgreSQL", "Redis", "JWT", "WebAuthn", "RBAC"],
    },
    {
      title: "Frontend",
      items: ["React", "Vite", "Tailwind", "HTML5", "CSS3"],
    },
    {
      title: "AI / Agents",
      items: ["LangChain", "AutoGen", "CrewAI", "Vector DBs", "RAG"],
    },
    {
      title: "Tools",
      items: ["Git", "GitHub", "Docker", "VS Code", "Neovim", "Linux"],
    },
  ];

  return (
    <section id="skills" className="skills">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">Stack</h2>
          <p className="section-subtitle">
            Technologies I work with
          </p>
        </div>
        <div className="skills-grid">
          {categories.map((cat) => (
            <div key={cat.title} className="skill-category">
              <div className="skill-category-title">{cat.title}</div>
              <div className="skill-list">
                {cat.items.map((item) => (
                  <span key={item} className="skill-item">{item}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
