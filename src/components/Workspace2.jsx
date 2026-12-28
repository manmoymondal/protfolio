export default function Workspace2() {
  const categories = [
    {
      title: "languages",
      items: ["JavaScript", "TypeScript", "Python", "SQL", "Bash"],
    },
    {
      title: "backend",
      items: ["Node.js", "Express", "Prisma", "PostgreSQL", "Redis", "JWT", "WebAuthn", "RBAC"],
    },
    {
      title: "frontend",
      items: ["React", "Vite", "Tailwind", "HTML5", "CSS3"],
    },
    {
      title: "tools",
      items: ["Git", "GitHub", "Docker", "VS Code", "Neovim", "Linux"],
    },
    {
      title: "ai / agents",
      items: ["LangChain", "AutoGen", "CrewAI", "Vector DBs", "RAG"],
    },
  ];

  return (
    <section className="workspace-content">
      <div className="w2-header">
        <h3>stack.toml</h3>
      </div>
      {categories.map((cat) => (
        <div key={cat.title} className="stack-category">
          <div className="stack-category-title">{cat.title}</div>
          <div className="stack-items">
            {cat.items.map((item) => (
              <span key={item} className="stack-item">
                {item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
