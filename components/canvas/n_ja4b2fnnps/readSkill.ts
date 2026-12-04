// Reads a SKILL.md: its name and description from the block at the top, what the AI should do from the rest.
export type SkillFile = { file: string; name: string; about: string; what: string };

// One value of the top block: plain, quoted, or carried over indented lines (>, | or simply wrapped)
function field(top: string, key: string) {
  const lines = top.split("\n"), i = lines.findIndex((l) => l.startsWith(`${key}:`));
  if (i < 0) return "";
  const first = lines[i].slice(key.length + 1).trim(), more: string[] = [];
  for (let n = i + 1; n < lines.length && (/^\s/.test(lines[n]) || !lines[n]); n++) more.push(lines[n].trim());
  const text = [/^[>|][+-]?\d?$/.test(first) ? "" : first, ...more].filter(Boolean).join(" ");
  const quoted = /^(["'])([\s\S]*)\1$/.exec(text);
  return !quoted ? text : quoted[1] === '"' ? quoted[2].replace(/\\(["\\])/g, "$1") : quoted[2].replace(/''/g, "'");
}

export async function readSkill(file: File): Promise<SkillFile | string> {
  if (!/\.(md|markdown)$/i.test(file.name)) return "That isn’t a skill file. Choose one that ends in .md.";
  if (file.size > 1_000_000) return "That file is too big. Choose one under 1 MB.";
  let text: string;
  try {
    text = (await file.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  } catch {
    return "That file couldn’t be opened. Try choosing it again.";
  }
  if (!text) return "That file is empty. Choose another one.";
  const top = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  const what = (top ? text.slice(top[0].length) : text).trim();
  const plain = file.name.replace(/\.[^.]+$/, "");
  // Without a name of its own: its heading, else what the file is called
  const name = (top && field(top[1], "name")) || /^#\s+(.+)$/m.exec(what)?.[1].trim() || (/^skill$/i.test(plain) ? "" : plain);
  return { file: file.name, name, about: top ? field(top[1], "description") : "", what };
}
