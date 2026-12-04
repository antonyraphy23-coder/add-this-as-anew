"use client";

import dynamic from "next/dynamic";
import BuilderScreen from "@/components/builder-app/Screen";

// The app's lists read the URL as they load, so the palette runs in the browser only, like the app itself.
const Palette = dynamic(() => import("./n_eh4nlbgx7o/Palette.jsx"), { ssr: false });

// MCPs & skills, "Paste to add": a command palette over Home, opened by the sidebar row.
export default function Design() {
  return (
    <div className="pta-host">
      <BuilderScreen route="/home-projects" heading="What are you launching today?" />
      <Palette />
    </div>
  );
}
