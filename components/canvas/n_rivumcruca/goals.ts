// What people come for, and the MCPs and skills that help with it, most useful first (names as in the lists).
export type Goal = { id: string; title: string; line: string; words: string; helps: string[] };

export const GOALS: Goal[] = [
  { id: "brand", title: "Use my brand", line: "Your logo, colours, fonts and voice", words: "logo colours fonts voice style",
    helps: ["Canva", "Figma", "brand-voice", "colour-palette", "type-pairing", "design-system", "Webflow", "Framer"] },
  { id: "content", title: "Pull in my content", line: "Docs, posts, photos and product facts", words: "docs posts photos images files cms",
    helps: ["Notion", "Google Drive", "Airtable", "WordPress.com", "Sanity", "Contentful", "Cloudinary", "Firecrawl", "Webflow", "Framer", "product-story", "case-study"] },
  { id: "look", title: "Make it look great", line: "Better layouts, on every screen", words: "design layout beautiful mobile inspiration",
    helps: ["Refero", "design-taste-frontend", "Mobbin", "premium-ui-pass", "stageshow", "mobile-polish", "dark-mode", "form-design", "Miro"] },
  { id: "motion", title: "Add motion and 3D", line: "Scroll effects, scenes and moving icons", words: "animation animate effects",
    helps: ["scroll-animations", "threejs-fundamentals", "svg-animations", "3d-product-viewer", "micro-interactions", "text-effects", "page-transitions", "shader-glsl", "anatomy", "3d-scenes", "particle-effects"] },
  { id: "code", title: "Work with my code", line: "Your repositories, hosting and database", words: "developer repository hosting deploy database bugs",
    helps: ["GitHub", "Vercel", "Supabase", "code-review", "GitLab", "Sentry", "Netlify", "Cloudflare", "Neon", "Playwright", "Context7", "clean-components", "faster-pages", "accessibility-check"] },
  { id: "pay", title: "Take payments", line: "Real products, prices and checkout links", words: "sell shop store checkout money prices",
    helps: ["Stripe", "Shopify", "PayPal", "pricing-page", "Square", "faq-writer", "form-design"] },
  { id: "grow", title: "Get more customers", line: "Search, emails and what visitors do", words: "marketing seo search grow analytics visitors email",
    helps: ["HubSpot", "PostHog", "seo-basics", "landing-page-copy", "Ahrefs", "Semrush", "Intercom", "Mixpanel", "Amplitude", "email-sequence", "social-images", "plain-english"] },
  { id: "team", title: "Keep up with my team", line: "Tasks, plans and feedback in one place", words: "tasks plans project feedback chat",
    helps: ["Slack", "Linear", "Asana", "Jira and Confluence", "ClickUp", "monday.com", "Todoist", "Miro", "Zapier", "launch-checklist"] },
];
