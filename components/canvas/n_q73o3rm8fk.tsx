"use client";

// MCPs & skills, guided two-pane: a modal over Home, opened by the sidebar row.
// The shared builder app stays as it is: this frame catches the row's click and the prompt menu's "Manage" here,
// and says "MCP" where the shared components say "plugin".
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, SyntheticEvent } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import type { Kind } from "./n_q73o3rm8fk/Modal";
import "./n_q73o3rm8fk/guided.css";

const Modal = dynamic(() => import("./n_q73o3rm8fk/Modal"), { ssr: false });

const toMcp = (s: string) => s.replace(/plugins/gi, "MCPs").replace(/plugin/gi, "MCP");
const ATTRS = ["aria-label", "title", "placeholder"];

function relabel(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>(".ext-trigger, .am, .am-sub, .prompt .btn.icon").forEach((el) => {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const text = node.nodeValue ?? "";
      if (/plugin/i.test(text)) node.nodeValue = toMcp(text);
    }
    [el, ...el.querySelectorAll<HTMLElement>("[aria-label], [title], [placeholder]")].forEach((n) =>
      ATTRS.forEach((a) => {
        const value = n.getAttribute(a);
        if (value && /plugin/i.test(value)) n.setAttribute(a, toMcp(value));
      }),
    );
  });
}

export default function Design() {
  const [open, setOpen] = useState(true);
  const [start, setStart] = useState<Kind | null>(null);
  const home = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const root = home.current;
    if (!root) return;
    relabel(root);
    const watch = new MutationObserver(() => relabel(root));
    watch.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => watch.disconnect();
  }, []);

  // "Manage …" in the prompt's menu opens this modal too, not the old page
  useEffect(() => {
    const manage = (e: Event) => {
      e.stopImmediatePropagation();
      setStart((e as CustomEvent<{ tab?: string }>).detail?.tab === "skills" ? "skill" : "mcp");
      setOpen(true);
    };
    window.addEventListener("ok:ext:manage", manage, true);
    return () => window.removeEventListener("ok:ext:manage", manage, true);
  }, []);

  // Closing hands focus back to the sidebar row
  useEffect(() => {
    if (open) opened.current = true;
    else if (opened.current) home.current?.querySelector<HTMLElement>(".ext-trigger")?.focus({ preventScroll: true });
  }, [open]);

  const fromRow = (e: SyntheticEvent) => {
    if (!(e.target as Element).closest?.(".ext-trigger")) return;
    e.preventDefault();
    e.stopPropagation();
    setStart(null);
    setOpen(true);
  };
  const fromKey = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") fromRow(e); };

  return (
    <div className="gtp-root">
      <div ref={home} inert={open} onClickCapture={fromRow} onKeyDownCapture={fromKey}>
        <BuilderScreen route="/home-projects" heading="What are you launching today?" />
      </div>
      {open && <Modal start={start} onClose={close} />}
    </div>
  );
}
