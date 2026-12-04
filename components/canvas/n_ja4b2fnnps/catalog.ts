// What the library offers on top of the app's own lists.
export type Kind = "mcp" | "skill";
export type Item = { name: string; desc: string; cat?: string; on?: boolean; meta?: string; logo?: string; keys?: string[]; facts?: [string, string][] }; // logo: whose mark a renamed one keeps; keys: the names of its secrets, never their values

const list = (rows: [string, string, string][]): Item[] => rows.map(([name, cat, desc]) => ({ name, cat, desc, on: false }));

export const MCP_CATS = ["Design", "Content", "Code", "Project", "Data", "Marketing", "Payments"];
export const SKILL_CATS = ["Design", "Motion", "3D", "Writing", "Marketing", "Code"];

export const MORE_MCPS = list([
  ["Figma", "Design", "Turn your Figma frames and styles into pages"],
  ["Slack", "Project", "Find decisions and feedback in your channels"],
  ["Google Drive", "Content", "Use your docs, sheets and files as source material"],
  ["Stripe", "Payments", "Use your real products, prices and payment links"],
  ["Supabase", "Data", "Read and update your database tables"],
  ["Vercel", "Code", "Check your deployments, logs and domains"],
  ["Asana", "Project", "Read your tasks and add new ones"],
  ["Airtable", "Data", "Fill pages with records from your bases"],
  ["Shopify", "Payments", "Show your store's products, prices and photos"],
  ["HubSpot", "Marketing", "Use your contacts, deals and campaign details"],
  ["Sanity", "Content", "Read and edit the content in your Sanity studio"],
  ["PostHog", "Data", "See what visitors do, then improve the page"],
  ["Miro", "Design", "Build from your boards, notes and diagrams"],
  ["Sentry", "Code", "Find errors on your site and help fix them"],
  ["Contentful", "Content", "Bring in your entries and images"],
  ["Cloudflare", "Code", "Manage your sites, storage and settings"],
  ["Ahrefs", "Marketing", "Find the search words your customers use"],
  ["ClickUp", "Project", "Read your tasks, docs and project plans"],
  ["PayPal", "Payments", "Create invoices and look up your payments"],
  ["Neon", "Data", "Work with your Postgres database in plain words"],
  ["Zapier", "Project", "Reach thousands of other apps from one place"],
  ["Cloudinary", "Content", "Find, crop and resize your images and videos"],
  ["Semrush", "Marketing", "Compare your search traffic with competitors"],
  ["GitLab", "Code", "Read your projects, issues and merge requests"],
  ["Intercom", "Marketing", "Learn what customers ask about most"],
  ["monday.com", "Project", "Read and update your boards"],
  ["Mixpanel", "Data", "Ask questions about how people use your product"],
  ["WordPress.com", "Content", "Read your posts, pages and site details"],
  ["Playwright", "Code", "Open your site in a browser and test it"],
  ["Square", "Payments", "Use your catalogue, orders and locations"],
  ["Netlify", "Code", "Create, deploy and manage your sites"],
  ["Amplitude", "Data", "Use your charts and product numbers"],
  ["Firecrawl", "Content", "Read any website and pull out its content"],
  ["Context7", "Code", "Give the AI up-to-date code documentation"],
  ["Todoist", "Project", "Read your to-dos and add new ones"],
]);

export const MORE_SKILLS = list([
  ["brand-voice", "Writing", "Make every line sound like your company"],
  ["landing-page-copy", "Writing", "Write clear headlines, benefits and buttons"],
  ["colour-palette", "Design", "Choose colours that work together and stay readable"],
  ["scroll-animations", "Motion", "Bring sections in smoothly as people scroll"],
  ["seo-basics", "Marketing", "Write titles and descriptions people find in search"],
  ["mobile-polish", "Design", "Make every page feel right on a phone"],
  ["pricing-page", "Marketing", "Lay out plans so people can choose quickly"],
  ["type-pairing", "Design", "Pick fonts and sizes that suit your brand"],
  ["accessibility-check", "Code", "Make your page work for everyone"],
  ["micro-interactions", "Motion", "Add small, useful reactions to buttons and forms"],
  ["plain-english", "Writing", "Swap jargon for words anyone understands"],
  ["product-story", "Writing", "Explain the problem, your answer and why it matters"],
  ["3d-product-viewer", "3D", "Let visitors turn your product around"],
  ["faster-pages", "Code", "Find what slows a page down and fix it"],
  ["faq-writer", "Writing", "Answer the questions that stop people buying"],
  ["dark-mode", "Design", "Design a dark version that is easy to read"],
  ["launch-checklist", "Marketing", "Check links, sharing images and forms before launch"],
  ["page-transitions", "Motion", "Move between pages without a hard jump"],
  ["3d-scenes", "3D", "Build a simple scene with light and depth"],
  ["design-system", "Design", "Keep buttons, spacing and colours the same everywhere"],
  ["form-design", "Design", "Make forms short, clear and easy to finish"],
  ["email-sequence", "Marketing", "Write welcome and follow-up emails"],
  ["clean-components", "Code", "Split pages into tidy parts you can reuse"],
  ["text-effects", "Motion", "Animate headlines without making them hard to read"],
  ["case-study", "Writing", "Turn a customer's result into a short story"],
  ["particle-effects", "3D", "Add dust, sparks or stars behind your content"],
  ["social-images", "Marketing", "Make the picture people see when you share a link"],
  ["code-review", "Code", "Look for bugs and risky changes before you publish"],
]);

// The app's own skills carry no category
export const SKILL_CAT: Record<string, string> = {
  "design-taste-frontend": "Design", stageshow: "Design", anatomy: "3D", "shader-glsl": "Motion",
  "threejs-fundamentals": "3D", "svg-animations": "Motion", "premium-ui-pass": "Design",
};

const WORDS: Record<string, string> = { seo: "SEO", faq: "FAQ", svg: "SVG", glsl: "GLSL", ui: "UI", threejs: "Three.js", "3d": "3D" };
export const skillTitle = (slug: string) => {
  const s = slug.split("-").map((w) => WORDS[w] || w).join(" ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Logos the app's BrandMark doesn't have (Simple Icons, 24 × 24)
export const LOGOS: Record<string, string> = {
  Figma: "M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z",
  Slack: "M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z",
  "Google Drive": "M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z",
  Stripe: "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z",
  Supabase: "M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z",
  Vercel: "m12 1.608 12 20.784H0Z",
  Asana: "M18.78 12.653c-2.882 0-5.22 2.336-5.22 5.22s2.338 5.22 5.22 5.22 5.22-2.34 5.22-5.22-2.336-5.22-5.22-5.22zm-13.56 0c-2.88 0-5.22 2.337-5.22 5.22s2.338 5.22 5.22 5.22 5.22-2.338 5.22-5.22-2.336-5.22-5.22-5.22zm12-6.525c0 2.883-2.337 5.22-5.22 5.22-2.882 0-5.22-2.337-5.22-5.22 0-2.88 2.338-5.22 5.22-5.22 2.883 0 5.22 2.34 5.22 5.22z",
};
