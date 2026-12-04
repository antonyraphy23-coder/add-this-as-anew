import { readFileSync } from "node:fs";
import path from "node:path";

import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";

import { designLoaders } from "@/app/canvas.generated";
import { KeepSection } from "@/app/originkit-section";
import { sectionLoaders } from "@/app/sections.generated";

// OriginKit Builder manages this file: a page of site.json with a Canvas design tried on it (the Canvas's Try on page),
// for the builder's preview only, at /originkit-canvas/try/<design>/<page id>/<place>: the design in place of one of
// the page's sections (`replace-<instance id>`) or put among them (`at-<position>`, 0 the top), or a design variation
// (`take`) in its own sections' places, each of them drawn by the part of it that varies it. Nothing is written: the
// page drawn as the site's route draws it, the design swapped in. Its wrapper is `originkit-trial`, so the builder can
// scroll to it. An export and a publish leave it out, as they do every file under app/originkit-canvas/.

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Try on page", robots: { index: false, follow: false } };

/** The tried design's wrapper: its anchor and its section id, which the builder scrolls to. */
const TRIAL = "originkit-trial";

/** Its frame over the page: 2px of the builder's iris inside a hairline of white, so it reads on light and dark sites. */
const TRIAL_EDGE = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  zIndex: 2147483000,
  boxShadow: "inset 0 0 0 2px #6366f1, inset 0 0 0 3px rgba(255, 255, 255, 0.85)",
} as const;

/** Its name at the frame's top left, in the same iris, so the page says which part is the design being tried. */
const TRIAL_TAG = {
  position: "absolute",
  top: 0,
  left: 0,
  padding: "2px 8px",
  borderBottomRightRadius: 6,
  background: "#6366f1",
  color: "#fff",
  font: "500 12px/16px Inter, ui-sans-serif, system-ui, sans-serif",
  letterSpacing: 0,
  whiteSpace: "nowrap",
} as const;

type SectionInstance = { readonly id: string; readonly slug: string };
type SitePage = { readonly id: string; readonly path: string; readonly title: string; readonly sections: ReadonlyArray<SectionInstance> };
type Props = { readonly params: Promise<{ readonly design: string; readonly page: string; readonly place: string }> };

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), file), "utf8"));
  } catch {
    return undefined;
  }
};

const pagesOf = (): ReadonlyArray<SitePage> => {
  const site = readJson("site.json") as { pages?: ReadonlyArray<SitePage> } | undefined;
  return site?.pages ?? [];
};

type SavedNode = { readonly id?: unknown; readonly props?: unknown; readonly name?: unknown; readonly varies?: unknown };

/** The slugs of the sections a design varies, as the Canvas saved them (none: it isn't a design variation). */
const variedBy = (node: SavedNode | undefined): ReadonlySet<string> =>
  new Set((Array.isArray(node?.varies) ? node.varies : []).flatMap((each: { slug?: unknown }) => (typeof each?.slug === "string" ? [each.slug] : [])));

const savedNode = (design: string): SavedNode | undefined =>
  (readJson("originkit-canvas.json") as { nodes?: ReadonlyArray<SavedNode> } | undefined)?.nodes?.find((node) => node.id === design);

// The props the Canvas's Controls saved on the design (none: its component's own defaults).
const savedProps = (node: SavedNode | undefined): Record<string, unknown> => {
  const props = node?.props;
  return typeof props === "object" && props !== null && !Array.isArray(props) ? (props as Record<string, unknown>) : {};
};

// The site's own page may have put its sections in a <main> with a class or data-* attributes of its own.
const mainAttributes = (): Record<string, string> => {
  const read = (readJson("site-meta.json") as { main?: unknown } | undefined)?.main;
  return Object.fromEntries(
    Object.entries(typeof read === "object" && read !== null ? read : {}).filter(
      (entry): entry is [string, string] => (entry[0] === "class" || /^data-[a-z0-9_.-]+$/.test(entry[0])) && typeof entry[1] === "string",
    ),
  );
};

type Loaded = { readonly default: ComponentType<Record<string, unknown>> };
/** A design variation's module: the sections it varies, by their slugs. */
type Take = { readonly sections?: Readonly<Record<string, ComponentType<Record<string, unknown>>>> };

/** What the page shows with the design tried on it, in order: its sections, and the design where `place` says. */
const tried = (page: SitePage, place: string): ReadonlyArray<SectionInstance | typeof TRIAL> | undefined => {
  if (place.startsWith("replace-")) {
    const instance = place.slice("replace-".length);
    if (!page.sections.some((section) => section.id === instance)) return undefined;
    return page.sections.map((section) => (section.id === instance ? TRIAL : section));
  }
  if (!place.startsWith("at-")) return undefined;
  const at = Number(place.slice("at-".length));
  if (!Number.isInteger(at) || at < 0 || at > page.sections.length) return undefined;
  return [...page.sections.slice(0, at), TRIAL, ...page.sections.slice(at)];
};

async function Load({ load, props }: { readonly load: () => Promise<Loaded>; readonly props: Record<string, unknown> }) {
  const { default: Component } = await load();
  return <Component {...props} />;
}

/** A design variation's part that varies the section `slug`. */
async function LoadPart({ load, slug }: { readonly load: () => Promise<unknown>; readonly slug: string }) {
  const Component = ((await load()) as Take).sections?.[slug];
  return Component === undefined ? null : <Component />;
}

/** The frame and the name over what's tried. */
const Edge = ({ name }: { readonly name: string | undefined }) => (
  <div aria-hidden="true" style={TRIAL_EDGE}>
    {name !== undefined && <span style={TRIAL_TAG}>{name}</span>}
  </div>
);

export default async function TryOnPage({ params }: Props) {
  const { design, page: pageId, place } = await params;
  const loadDesign = Object.hasOwn(designLoaders, design) ? designLoaders[design] : undefined;
  const page = pagesOf().find((each) => each.id === pageId);
  const node = savedNode(design);
  const varied = place === "take" ? variedBy(node) : undefined;
  const entries = page === undefined ? undefined : varied === undefined ? tried(page, decodeURIComponent(place)) : page.sections;
  if (loadDesign === undefined || entries === undefined || varied?.size === 0) notFound();
  const { class: mainClass, ...main } = mainAttributes();
  const name = typeof node?.name === "string" && node.name.trim() !== "" ? node.name : "Design";
  const seen = new Map<string, number>();
  const firstVaried = varied === undefined ? undefined : page?.sections.find(({ slug }) => varied.has(slug))?.id;
  return (
    <main className={mainClass === undefined ? "min-h-screen" : `min-h-screen ${mainClass}`} {...main}>
      {entries.map((entry) => {
        if (entry === TRIAL) {
          return (
            // Scrolled to with 15% of the frame above it, so the seam with the section before it is in view.
            <div key={TRIAL} id={TRIAL} className="relative" style={{ scrollMarginTop: "15vh" }} data-section-id={TRIAL} data-section-slug={design}>
              <KeepSection id={TRIAL}>
                <Load load={loadDesign} props={savedProps(node)} />
              </KeepSection>
              {/* Where the tried design starts and ends, and its name: the builder's marks over it, never the site's. */}
              <Edge name={name} />
            </div>
          );
        }
        const load = sectionLoaders[entry.slug];
        const count = (seen.get(entry.slug) ?? 0) + 1;
        seen.set(entry.slug, count);
        if (varied?.has(entry.slug) === true) {
          // In the section's own wrapper, so its anchor and what the site's styles say of it hold.
          const first = entry.id === firstVaried;
          return (
            <div key={entry.id} id={count === 1 ? entry.slug : `${entry.slug}-${count}`} className="relative scroll-mt-24" data-section-id={first ? TRIAL : entry.id} data-section-slug={entry.slug}>
              <KeepSection id={entry.id}>
                <LoadPart load={loadDesign} slug={entry.slug} />
              </KeepSection>
              <Edge name={first ? name : undefined} />
            </div>
          );
        }
        return (
          <div key={entry.id} id={count === 1 ? entry.slug : `${entry.slug}-${count}`} className="scroll-mt-24" data-section-id={entry.id} data-section-slug={entry.slug}>
            {load !== undefined && (
              <KeepSection id={entry.id}>
                <Load load={load as () => Promise<Loaded>} props={{}} />
              </KeepSection>
            )}
          </div>
        );
      })}
    </main>
  );
}
