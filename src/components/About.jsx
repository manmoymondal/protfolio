export default function About() {
  return (
    <section id="about" className="about">
      <div className="container">
        <div className="about-content">
          <p>
            I&rsquo;m a developer focused on <mark className="mark">backend
            architecture</mark>, <mark className="mark">AI agent systems</mark>,
            and <mark className="mark">full-stack applications</mark>. I enjoy
            taking complex problems and turning them into clean, maintainable code.
          </p>
          <p>
            Currently building <mark className="mark">Sentinel-IAM</mark>
            (multi-tenant IAM with WebAuthn and RBAC),
            <mark className="mark">EduCore</mark> (a full-stack learning
            platform), and <mark className="mark">DevTinder</mark> (developer
            matching by tech stack). Open to <mark className="mark">SDE 1–2
            roles</mark>.
          </p>
          <div className="about-links">
            <a href="https://linkedin.com/in/manmoymondal" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href="https://github.com/manmoymondal" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </div>
    </section>
  );
}
