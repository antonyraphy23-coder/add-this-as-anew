import { readFileSync } from "node:fs";
import path from "node:path";

import type { NextConfig } from "next";

// An address as Next takes it: in its path and hash these characters are a pattern's, so they go as their codes, which
// mean the same to whoever serves it.
const plain = (text: string) => text.replace(/[:()*+{}]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const address = (to: string) => {
  const [, origin = "", pathname = "", search = "", hash = ""] = /^(https?:\/\/[^/?#]*)?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(to) ?? [];
  return `${origin}${plain(pathname)}${search}${plain(hash)}`;
};

// Site settings' redirects (site.json), for the preview and an exported site; a publish writes a page at each old
// address instead. One at a page's own address is that page.
const redirects = (): Array<{ source: string; destination: string; permanent: boolean }> => {
  try {
    const site = JSON.parse(readFileSync(path.join(process.cwd(), "site.json"), "utf8")) as {
      settings?: { redirects?: ReadonlyArray<{ from?: unknown; to?: unknown }> };
      pages?: ReadonlyArray<{ path?: unknown }>;
    };
    const pages = new Set((site.pages ?? []).map((page) => page.path));
    return (site.settings?.redirects ?? []).flatMap(({ from, to }) =>
      typeof from === "string" && /^\/[A-Za-z0-9._~%/-]+$/.test(from) && typeof to === "string" && /^(\/(?!\/)|https?:\/\/)/i.test(to) && !pages.has(from)
        ? [{ source: from, destination: address(to), permanent: true }]
        : [],
    );
  } catch {
    return [];
  }
};

const nextConfig: NextConfig = {
  devIndicators: false,
  // The builder runs `next dev --hostname 127.0.0.1` and shows it in an iframe; the iframe's own document requests
  // /_next/* and the HMR socket, so its origin (not the builder's localhost:5173 or file://) is the one to allow.
  allowedDevOrigins: ["127.0.0.1"],
  redirects: async () => redirects(),
};

export default nextConfig;
