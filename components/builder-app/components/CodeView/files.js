// ponytail: sample project files for the Code view; the real tree comes from the site's repo once agents write to it.
export const FILES = {
  'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Glimmer Vale</title>
    <link rel="icon" href="/favicon.svg" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`,
  'package.json': `{
  "name": "glimmer-vale",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "vite": "^7.0.0"
  }
}
`,
  'src/main.jsx': `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Work from './pages/Work.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/work" element={<Work />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
`,
  'src/pages/Home.jsx': `import Hero from '../components/Hero.jsx';
import WorkGrid from '../components/WorkGrid.jsx';
import Footer from '../components/Footer.jsx';

// Home: the hero, a preview of selected work, then the footer.
export default function Home() {
  return (
    <main>
      <Hero
        kicker="Selected work [03]"
        title="From blue dusk to golden hour."
        cta={{ label: 'All projects', href: '/work' }}
      />
      <WorkGrid limit={3} />
      <Footer />
    </main>
  );
}
`,
  'src/pages/Work.jsx': `import WorkGrid from '../components/WorkGrid.jsx';
import Footer from '../components/Footer.jsx';

export default function Work() {
  return (
    <main className="work">
      <h1>Work</h1>
      <WorkGrid />
      <Footer />
    </main>
  );
}
`,
  'src/components/Hero.jsx': `export default function Hero({ kicker, title, cta }) {
  return (
    <section className="hero" data-section="Hero">
      <p className="kicker">{kicker}</p>
      <h1>{title}</h1>
      <a className="btn" href={cta.href}>{cta.label}</a>
    </section>
  );
}
`,
  'src/components/WorkGrid.jsx': `const PROJECTS = [
  { name: 'Nocturne', year: 2026, image: '/images/nocturne.jpg' },
  { name: 'Landscape', year: 2025, image: '/images/landscape.jpg' },
  { name: 'After', year: 2025, image: '/images/after.jpg' },
];

export default function WorkGrid({ limit = PROJECTS.length }) {
  return (
    <section className="grid" data-section="Work">
      {PROJECTS.slice(0, limit).map(p => (
        <figure key={p.name}>
          <img src={p.image} alt="" loading="lazy" />
          <figcaption>{p.name} · {p.year}</figcaption>
        </figure>
      ))}
    </section>
  );
}
`,
  'src/components/Footer.jsx': `export default function Footer() {
  return (
    <footer data-section="Footer">
      <p>© 2026 Glimmer Vale</p>
      <a href="mailto:hello@glimmervale.studio">hello@glimmervale.studio</a>
    </footer>
  );
}
`,
  'src/styles.css': `:root {
  --ink: #0d0d0f;
  --paper: #f4efe6;
  --accent: #e8a33d;
  font-family: 'Inter', system-ui, sans-serif;
}

body { margin: 0; background: var(--ink); color: var(--paper); }

.hero { min-height: 80vh; display: grid; place-content: center; text-align: center; }
.hero h1 { font-size: clamp(40px, 7vw, 96px); letter-spacing: -0.03em; }
.kicker { opacity: 0.6; text-transform: uppercase; letter-spacing: 0.1em; }

.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding: 48px; }
.grid img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 12px; }
`,
  'public/favicon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <circle cx="16" cy="16" r="14" fill="#e8a33d" />
</svg>
`,
  'vite.config.js': `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()] });
`,
  'AGENTS.md': `# Glimmer Vale

Portfolio site for a landscape photographer. Built and edited by agents in OriginKit.

- Pages live in \`src/pages\`, sections in \`src/components\`.
- Keep the palette to ink, paper and one amber accent.
`,
};
