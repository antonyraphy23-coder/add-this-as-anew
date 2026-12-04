// ponytail: sample usage; real numbers come from each connected agent's account (Claude / OpenAI usage APIs).
// ?usage=85 forces the Claude session figure (shows the near-limit chip for review).
const forced = +new URLSearchParams(location.search).get('usage');
export const WARN = 80;   // % of a session that counts as "near the limit"
export const AGENTS = [
  { id: 'claude', name: 'Claude', plan: 'Max', manage: 'https://claude.ai/settings/usage',
    session: { used: forced || 45, resets: '9:00 PM' }, week: { used: 20, resets: 'Thursday 7:30 AM' },
    models: [['Opus 5.5', 62], ['Sonnet 5.5', 28], ['Haiku 5.5', 10]] },
  { id: 'openai', name: 'ChatGPT', plan: 'Plus', manage: 'https://chatgpt.com/#settings',
    session: { used: 12, resets: '6:40 PM' }, week: { used: 34, resets: 'Monday 9:00 AM' },
    models: [['GPT-6-Luna', 71], ['GPT-5.6-Terra', 29]] },
];
