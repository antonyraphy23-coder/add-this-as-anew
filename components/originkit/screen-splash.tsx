"use client";

import { useEffect, useRef, useState } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import ScreenHeading from "@/components/builder-app/ScreenHeading";
import Mono from "@/components/originkit/ui/screen-splash/Mono";
import "@/components/originkit/ui/screen-splash/caps.css";
import "@/components/originkit/ui/screen-splash/hairline.css";
import "@/components/originkit/ui/screen-splash/orbit.css";
import "@/components/originkit/ui/screen-splash/picker.css";

type Tagline = "caps" | "mono";
type Loader = "none" | "hairline" | "spinner";

const TAGLINES: { id: Tagline; label: string }[] = [
  { id: "caps", label: "Tagline, caps & tracked" },
  { id: "mono", label: "Light shafts, monochrome" },
];
// The loader each version opens with: picking the version picks it too.
const OWN_LOADER: Record<Tagline, Loader> = { caps: "none", mono: "none" };
const LOADERS: { id: Loader; label: string }[] = [
  { id: "none", label: "None" },
  { id: "hairline", label: "Hairline progress" },
  { id: "spinner", label: "Orbit spinner" },
];

function HairlineLoader() {
  return (
    <div className="splash-hp-loader" role="progressbar" aria-label="Loading">
      <div className="splash-hp-track">
        <div className="splash-hp-fill" />
      </div>
    </div>
  );
}

function OrbitLoader() {
  return (
    <div className="splash-orbit-loader" role="status" aria-live="polite">
      <svg className="splash-orbit-loader__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle className="splash-orbit-loader__track" cx="9" cy="9" r="7.5" strokeWidth="1.25" />
        <circle className="splash-orbit-loader__arc" cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round" strokeDasharray="11.8 47.1" />
        <circle className="splash-orbit-loader__done" cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round" strokeDasharray="47.13 47.13" />
      </svg>
      <span className="splash-orbit-loader__labels">
        <span className="splash-orbit-loader__label is-start">Starting up</span>
        <span className="splash-orbit-loader__label is-ready">Ready</span>
      </span>
    </div>
  );
}

const Chevron = () => (
  <svg className="splash-pick__chev" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Tick = () => (
  <svg className="splash-pick__tick" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="m3 7.5 2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Picker<T extends string>({
  name, value, options, open, onOpen, onPick,
}: {
  name: string; value: T; options: { id: T; label: string }[];
  open: boolean; onOpen: (open: boolean) => void; onPick: (v: T) => void;
}) {
  const current = options.find((o) => o.id === value)?.label;
  return (
    <div className="splash-pick__wrap">
      <button type="button" className="splash-pick__btn" aria-haspopup="menu" aria-expanded={open} onClick={() => onOpen(!open)}>
        {name}
        <span className="splash-pick__sub">· {current}</span>
        <Chevron />
      </button>
      {open && (
        <ul className="splash-pick__menu" role="menu" aria-label={name}>
          {options.map((o) => (
            <li key={o.id} role="none">
              <button type="button" role="menuitemradio" aria-checked={o.id === value} className="splash-pick__item" onClick={() => onPick(o.id)}>
                {o.label}
                <Tick />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Splash (held) with the "Tagline, caps & tracked" opening, plus two switchers top right:
// Variations picks the tagline animation, Loading adds a loader under it. Every pick replays the opening.
export default function Screen() {
  const [tagline, setTagline] = useState<Tagline>("caps");
  const [loader, setLoader] = useState<Loader>(OWN_LOADER.caps);
  const [menu, setMenu] = useState<"tagline" | "loader" | null>(null);
  const [run, setRun] = useState(0);
  const pickRef = useRef<HTMLDivElement>(null);
  const [readLink, setReadLink] = useState(false);

  // A shared link opens on its pick: ?tagline=mono&loading=hairline (read after mount, so the server's HTML matches).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("tagline");
    const l = q.get("loading");
    if (TAGLINES.some((o) => o.id === t)) setTagline(t as Tagline);
    if (LOADERS.some((o) => o.id === l)) setLoader(l as Loader);
    else setLoader(OWN_LOADER[t as Tagline] ?? OWN_LOADER.caps);
    setReadLink(true);
  }, []);

  // …and every pick is written back into the address, so copying it shares exactly what's on screen.
  useEffect(() => {
    if (!readLink) return;
    const url = new URL(window.location.href);
    if (tagline === "caps") url.searchParams.delete("tagline"); else url.searchParams.set("tagline", tagline);
    if (loader === OWN_LOADER[tagline]) url.searchParams.delete("loading"); else url.searchParams.set("loading", loader);
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url.href);
  }, [tagline, loader, readLink]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onDown = (e: PointerEvent) => {
      if (!pickRef.current?.contains(e.target as Node)) setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [menu]);

  const replay = () => setRun((r) => r + 1);
  const key = `${tagline}-${loader}-${run}`;

  return (
    <>
      <ScreenHeading>If you can imagine it, you can build it.</ScreenHeading>
      {tagline === "mono" ? (
        <Mono key={key} loader={loader} />
      ) : (
        <div key={key} className="splash-caps-take">
          <BuilderScreen route="/splash?hold&tagline" />
          {loader === "hairline" && <HairlineLoader />}
          {loader === "spinner" && <OrbitLoader />}
        </div>
      )}

      <div className="splash-pick" ref={pickRef}>
        <Picker
          name="Variations" value={tagline} options={TAGLINES}
          open={menu === "tagline"} onOpen={(o) => setMenu(o ? "tagline" : null)}
          onPick={(v) => {
            setTagline(v);
            setLoader(OWN_LOADER[v]);
            setMenu(null);
            replay();
          }}
        />
        <Picker
          name="Loading" value={loader} options={LOADERS}
          open={menu === "loader"} onOpen={(o) => setMenu(o ? "loader" : null)}
          onPick={(v) => { setLoader(v); setMenu(null); replay(); }}
        />
        <button type="button" className="splash-pick__btn splash-pick__replay" aria-label="Replay the opening" onClick={replay}>
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2.5 7a4.5 4.5 0 1 0 1.3-3.2M2.5 2v2.5H5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </>
  );
}
