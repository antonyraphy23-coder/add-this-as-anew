import { readFileSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";

import { designLoaders } from "../../canvas.generated";
import { KeepSection } from "../../originkit-section";
import { BackdropFollower, LiveDesign, RefreshOnProps } from "../design-props";

// OriginKit Builder manages this file: it draws one design of the builder's Canvas alone, at /originkit-canvas/<id>,
// inside the site's own layout (its CSS, fonts, motion gate and the preview's link), the way the page route draws a
// section: in a <main>, in a <div data-section-id> the builder's preview finds it by, in KeepSection, its module loaded
// inside it. Its code is components/canvas/<id>.tsx, listed in app/canvas.generated.tsx. Only for the builder's
// preview: an export and a publish leave it out (a static export can't build a route with no known params).

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Canvas design", robots: { index: false, follow: false } };

type Props = { readonly params: Promise<{ readonly design: string }> };

// The site's own page may have put its sections in a <main> with a class or data-* attributes of its own:
// site-meta.json's "main", carried onto this <main> as the page route does.
const mainAttributes = (): Record<string, string> => {
  try {
    const read = (JSON.parse(readFileSync(path.join(process.cwd(), "site-meta.json"), "utf8")) as { main?: unknown }).main;
    return Object.fromEntries(
      Object.entries(typeof read === "object" && read !== null ? read : {}).filter(
        (entry): entry is [string, string] => (entry[0] === "class" || /^data-[a-z0-9_.-]+$/.test(entry[0])) && typeof entry[1] === "string",
      ),
    );
  } catch {
    return {};
  }
};

type SavedNode = { readonly id?: unknown; readonly props?: unknown; readonly backdrop?: unknown; readonly from?: { readonly _tag?: unknown } };

// The design's node in originkit-canvas.json, as the Canvas saved it.
const savedNode = (design: string): SavedNode | undefined => {
  try {
    const doc = JSON.parse(readFileSync(path.join(process.cwd(), "originkit-canvas.json"), "utf8")) as { nodes?: ReadonlyArray<SavedNode> };
    return doc.nodes?.find((node) => node.id === design);
  } catch {
    return undefined;
  }
};

// The props the Canvas's Controls saved on the design's node (none: its component's own defaults).
const savedProps = (node: SavedNode | undefined): Record<string, unknown> => {
  const props = node?.props;
  return typeof props === "object" && props !== null && !Array.isArray(props) ? (props as Record<string, unknown>) : {};
};

// What the design is drawn on: the node's backdrop, else (as the builder's designBackdrop says) the site's own page for
// a copy of a page's section, a dark stage for anything else, which a component made for a dark page needs.
type Backdrop = "site" | "dark" | "light";
const backdropOf = (node: SavedNode | undefined): Backdrop =>
  node?.backdrop === "site" || node?.backdrop === "dark" || node?.backdrop === "light"
    ? node.backdrop
    : node?.from?._tag === "Section"
      ? "site"
      : "dark";

// Dark and light paint the <main>, and the page behind it (html and body, wherever the main doesn't reach), so none of
// the site's own background shows; color-scheme follows, for form controls and scrollbars. Site adds nothing.
// The design's box, when it draws one element, is the frame's window at least: a component that fills its parent
// (height: 100%, as React Bits' and most canvas or shader components do) gets the window's height instead of 0, so it
// never draws into a box with no height (an empty frame); one with its own height keeps it, at the top. The window's
// height is 100dvb, not 100vh: the builder holds a design's vh at its device's screen (originkit-screen.ts, which
// leaves dvb alone) so a box grown to fit its page doesn't grow the page, while a filler still fills the box it's in.
const BACKDROP_CSS = `
:root:has(main[data-canvas-backdrop="dark"]), :root:has(main[data-canvas-backdrop="dark"]) body,
main[data-canvas-backdrop="dark"] { background: #0a0a0c !important; color-scheme: dark; }
main[data-canvas-backdrop="dark"] { color: #f4f4f5; }
:root:has(main[data-canvas-backdrop="light"]), :root:has(main[data-canvas-backdrop="light"]) body,
main[data-canvas-backdrop="light"] { background: #ffffff !important; color-scheme: light; }
main[data-canvas-backdrop="light"] { color: #0a0a0c; }
[data-canvas-design]:not(:has(> * + *)) { display: grid; grid-template-rows: minmax(100dvb, auto); align-items: start; }
`;

/**
 * The design's module, loaded inside its KeepSection (a module that throws as it loads is the design's error), drawn
 * with its saved props: a client component live as the Controls move, a server one fetched again once they're saved.
 */
async function LoadDesign({
  id,
  load,
  props,
}: {
  readonly id: string;
  readonly load: () => Promise<{ readonly default: ComponentType<Record<string, unknown>> }>;
  readonly props: Record<string, unknown>;
}) {
  const { default: Design } = await load();
  const client = (Design as unknown as { $$typeof?: symbol }).$$typeof === Symbol.for("react.client.reference");
  if (client) return <LiveDesign id={id} component={Design} initial={props} />;
  return (
    <>
      <Design {...props} />
      <RefreshOnProps id={id} />
    </>
  );
}

export default async function CanvasDesign({ params }: Props) {
  const { design } = await params;
  const load = Object.hasOwn(designLoaders, design) ? designLoaders[design] : undefined;
  if (load === undefined) notFound();
  const { class: mainClass, ...main } = mainAttributes();
  const node = savedNode(design);
  const backdrop = backdropOf(node);
  return (
    <main
      className={mainClass === undefined ? "min-h-screen" : `min-h-screen ${mainClass}`}
      {...main}
      data-canvas-backdrop={backdrop}
    >
      <style>{BACKDROP_CSS}</style>
      <BackdropFollower id={design} />
      <div id={design} data-section-id={design} data-section-slug={design} data-canvas-design={design}>
        <KeepSection id={design}>
          <LoadDesign id={design} load={load} props={savedProps(node)} />
        </KeepSection>
      </div>
    </main>
  );
}
