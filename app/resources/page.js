export const metadata = {
  title: "Resources — Cottage Randwick",
  description: "Our other projects: American Mega Mart, TeachPrep AI and The Brain Games.",
};

const PROJECTS = [
  {
    name: "American Mega Mart",
    description: "Our online store — shop everyday essentials and more.",
    url: "https://www.americanmegamart.com",
    label: "americanmegamart.com",
  },
  {
    name: "TeachPrep AI",
    description: "AI-powered tools to help teachers prepare lessons faster.",
    url: "https://teachprepai.site",
    label: "teachprepai.site",
  },
  {
    name: "The Brain Games",
    description: "Fun brain-training games to sharpen your mind.",
    url: "https://www.thebraingames.online",
    label: "thebraingames.online",
  },
  {
    name: "Muhammad Faraz Hussain — Portfolio",
    description: "The web development portfolio of Muhammad Faraz Hussain.",
    url: "https://muhammadfarazhussain.me",
    label: "muhammadfarazhussain.me",
  },
];

export default function ResourcesPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text)",
        animation: "none",
        transition: "none",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "48px 20px 64px" }}>
        <a
          href="/"
          style={{
            color: "var(--orange)",
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 1,
            textDecoration: "none",
          }}
        >
          ← COTTAGE RANDWICK
        </a>
        <p
          style={{
            margin: "36px 0 8px",
            color: "var(--orange)",
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          OUR OTHER PROJECTS
        </p>
        <h1 style={{ margin: "0 0 12px", fontSize: 36, lineHeight: 1.15 }}>Resources</h1>
        <p style={{ margin: "0 0 32px", color: "var(--muted)", fontSize: 16, lineHeight: 1.6 }}>
          Alongside Cottage Randwick, we run a few other projects online. You can visit them below.
        </p>
        <div style={{ display: "grid", gap: 16 }}>
          {PROJECTS.map((project) => (
            <a
              key={project.url}
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "block",
                padding: "22px 24px",
                background: "var(--card)",
                border: "1px solid var(--line)",
                borderRadius: 18,
                color: "var(--text)",
                textDecoration: "none",
                animation: "none",
                transition: "none",
              }}
            >
              <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>{project.name}</h2>
              <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: 15, lineHeight: 1.55 }}>
                {project.description}
              </p>
              <span style={{ color: "#f97316", fontSize: 14, fontWeight: 700 }}>
                {project.label} →
              </span>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
