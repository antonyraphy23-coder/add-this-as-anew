"use client";

// Home with the MCPs & skills library open over it. The sidebar row (and the prompt's + menu) open this modal
// instead of the old full page; the shared builder-app screens stay as they are.
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import dynamic from "next/dynamic";
import BuilderScreen from "@/components/builder-app/Screen";
import type { Kind } from "@/components/canvas/n_1banfxxbs8/catalog";
import "@/components/canvas/n_1banfxxbs8/connected.css";

// The app's lists read the URL as they load, so the library is browser-only, like the app
const Library = dynamic(() => import("@/components/canvas/n_1banfxxbs8/Library"), { ssr: false });

const ATTRS = ["aria-label", "title", "placeholder"];
const reword = (s: string) => s.replace(/plugin/gi, "MCP");

// The shared Home still says "plugin": reword it in this frame only
function rewordIn(root: Node) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = walk.nextNode()) {
    if (n instanceof Element) {
      for (const a of ATTRS) {
        const v = n.getAttribute(a);
        if (v && reword(v) !== v) n.setAttribute(a, reword(v));
      }
    } else if (n.nodeValue && n.parentElement?.tagName !== "TEXTAREA" && reword(n.nodeValue) !== n.nodeValue) {
      n.nodeValue = reword(n.nodeValue);
    }
  }
}

export default function Design() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<Kind>("mcp");
  const home = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  useEffect(() => {
    const el = home.current;
    if (!el) return;
    rewordIn(el);
    const seen = new MutationObserver((list) => list.forEach((m) => (m.type === "childList" ? m.addedNodes.forEach(rewordIn) : rewordIn(m.target))));
    seen.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => seen.disconnect();
  }, []);

  // Closing hands the cursor back to the sidebar row
  useEffect(() => {
    if (!open && opened.current) home.current?.querySelector<HTMLElement>(".ext-trigger")?.focus({ preventScroll: true });
    opened.current = open;
  }, [open]);

  const close = useCallback(() => setOpen(false), []);
  const catchOpen = (e: SyntheticEvent) => {
    const hit = (e.target as Element).closest(".ext-trigger, .am-foot, .am-opt.off:has(.am-connect)");
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    const menu = hit.closest(".am-sub");
    if (menu) setTab(menu.getAttribute("aria-label") === "Skills" ? "skill" : "mcp");
    setOpen(true);
  };

  return (
    <>
      <div ref={home} inert={open} onClickCapture={catchOpen} onKeyDownCapture={(e) => { if (e.key === "Enter" || e.key === " ") catchOpen(e); }}>
        <BuilderScreen route="/home-projects" heading="What are you launching today?" />
      </div>
      <Library open={open} tab={tab} setTab={setTab} onClose={close} />
    </>
  );
}
